#!/usr/bin/env bash
set -euo pipefail

image=eclipse-temurin:21-jdk-jammy
if [[ $# == 0 ]]; then
    for check in normal infinite runtime compile pids network; do
        case "$check" in
            normal)   expected_exit=0; expected_text=spike-ok ;;
            infinite) expected_exit=124; expected_text='' ;;
            runtime)  expected_exit=1; expected_text=spike-runtime ;;
            compile)  expected_exit=65; expected_text=error: ;;
            pids)     expected_exit=0; expected_text=pids-limit-hit ;;
            network)  expected_exit=0; expected_text=network-blocked ;;
        esac
        status=0
        output=$(docker run --rm -i --init --network none --memory 256m --cpus 1 \
            --pids-limit 64 --read-only --tmpfs /tmp:rw,size=64m --user 1000:1000 \
            "$image" bash -s -- "$check" < "$0" 2>&1) || status=$?
        printf '[%s] exit=%s (expected %s)\n%s\n' "$check" "$status" "$expected_exit" "$output"
        if [[ "$status" != "$expected_exit" || "$output" != *"$expected_text"* ]]; then
            printf 'Spike failed at %s\n' "$check" >&2
            exit 1
        fi
    done
    exit
fi

cd /tmp
case "$1" in
    normal)   source='class Main { public static void main(String[] args) { System.out.println("spike-ok"); } }' ;;
    infinite) source='class Main { public static void main(String[] args) { while (true) {} } }' ;;
    runtime)  source='class Main { public static void main(String[] args) { throw new IllegalStateException("spike-runtime"); } }' ;;
    compile)  source='class Main { syntax error }' ;;
    pids) source='
import java.io.IOException;
import java.util.ArrayList;

class Main {
    public static void main(String[] args) {
        var children = new ArrayList<Process>();
        try {
            for (int attempt = 0; attempt < 80; attempt++) {
                try {
                    children.add(new ProcessBuilder("/bin/sleep", "5").start());
                } catch (IOException ex) {
                    System.out.println("spawn-denied after " + children.size() + " children");
                    return;
                }
            }
            throw new AssertionError("All 80 process starts succeeded");
        } finally {
            for (Process child : children) {
                child.destroyForcibly();
            }
        }
    }
}' ;;
    network) source='
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketException;

class Main {
    public static void main(String[] args) throws Exception {
        try (var socket = new Socket()) {
            socket.connect(new InetSocketAddress("192.0.2.1", 80), 1000);
        } catch (SocketException blocked) {
            System.out.println("network-blocked: " + blocked.getMessage());
            return;
        }
        throw new AssertionError("Outbound connection succeeded");
    }
}' ;;
    *) exit 64 ;;
esac

printf '%s\n' "$source" > Main.java
timeout --kill-after=1s 15s javac -J-XX:ActiveProcessorCount=1 -d /tmp Main.java || exit 65
if [[ "$1" == pids ]]; then
    read -r key before < /sys/fs/cgroup/pids.events
    [[ "$key" == max && $(cat /sys/fs/cgroup/pids.max) == 64 ]]
    timeout --kill-after=1s 4s java -XX:ActiveProcessorCount=1 -cp /tmp Main
    read -r key after < /sys/fs/cgroup/pids.events
    [[ "$key" == max && "$after" -gt "$before" ]]
    printf 'pids-limit-hit (cgroup rejection count %s -> %s)\n' "$before" "$after"
else
    timeout --kill-after=1s 2s java -XX:ActiveProcessorCount=1 -cp /tmp Main
fi
