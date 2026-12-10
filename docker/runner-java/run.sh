#!/usr/bin/env bash
set -euo pipefail
umask 077

limit_ms=${1-}
if [[ ! "$limit_ms" =~ ^[1-9][0-9]{0,9}$ ]]; then
    echo "Expected a positive time limit in milliseconds" >&2
    exit 64
fi
printf -v time_limit '%d.%03ds' "$((limit_ms / 1000))" "$((limit_ms % 1000))"

mkdir -p /tmp/codearena-work
mkdir -p /work/tests /work/out /work/classes
cd /work

# The judge sends the source followed by one UTF-8, base64-encoded input per line.
IFS= read -r source
printf '%s' "${source%$'\r'}" | base64 --decode > Main.java
test_count=0
while IFS= read -r input; do
    test_count=$((test_count + 1))
    printf '%s' "${input%$'\r'}" | base64 --decode > "tests/$test_count.in"
done

keep_prefix() {
    head -c "$1" || return
    # Drain the rest so a full output buffer does not change the exit status.
    cat >/dev/null
}

emit_file() {
    base64 -w0 -- "$1"
    printf '\n'
}

set +e
timeout --kill-after=1s 15s javac -J-XX:ActiveProcessorCount=1 -proc:none \
    -encoding UTF-8 -d classes Main.java 2>&1 | keep_prefix 65536 > compile.txt
statuses=("${PIPESTATUS[@]}")
set -e
if (( statuses[1] != 0 )); then
    exit 74
fi
if (( statuses[0] != 0 )); then
    printf 'CE\n'
    emit_file compile.txt
    exit 0
fi
rm -- compile.txt

for ((test=1; test<=test_count; test++)); do
    started=$(date +%s%3N)
    set +e
    timeout --kill-after=1s "$time_limit" java -XX:ActiveProcessorCount=1 \
        -cp /work/classes Main < "tests/$test.in" 2>/dev/null |
        keep_prefix 65537 > "out/$test.out"
    statuses=("${PIPESTATUS[@]}")
    set -e
    if (( statuses[1] != 0 )); then
        exit 74
    fi
    finished=$(date +%s%3N)
    elapsed=$((finished - started))
    if (( elapsed < 0 )); then
        elapsed=0
    fi
    printf '%d %d\n' "${statuses[0]}" "$elapsed" > "out/$test.meta"
    truncated=0
    if (( $(wc -c < "out/$test.out") > 65536 )); then
        truncate -s 65536 -- "out/$test.out"
        truncated=1
    fi
    printf 'TEST %d %d %d\n' "${statuses[0]}" "$elapsed" "$truncated"
    emit_file "out/$test.out"
done
printf 'DONE\n'
