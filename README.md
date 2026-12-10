# CodeArena_JEE
CodeArena is an online programming judge with a standalone Java judge, a Jakarta EE backend, and an Angular frontend.

## Development environment

Open the repository in a GitHub Codespace and wait for the dev container to finish building. The first build downloads Java 21, Maven, Docker, and Node.js 22. A two-core Codespace is sufficient for the judge checks. Run the Docker and Maven checks sequentially.

```bash
java -version
mvn -v
docker run --rm hello-world
```

## Java submission spike

Run from the repository root on Linux with Docker running. The first run pulls the Temurin 21 image. The script stops at the first failed check and leaves all Docker limits enabled.

```bash
bash docker/spike-java.sh
```

Expected exits are 0 for normal output, 124 for the infinite loop, 1 for an uncaught exception, and 65 for a compile error. The bounded process test checks the cgroup v2 rejection counter and the network test checks that an outbound connection fails. Both probes exit 0 when containment works.

## Build the runner and test the judge

Run from the repository root. The first Maven run downloads the compiler, test runner, and JUnit dependencies. The suite runs serially and each submission container is capped at one CPU and 256 MiB. Java 21, Maven, and a reachable Docker engine are sufficient.

```bash
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
mvn -f judge/pom.xml test
```

To check the Java runner by itself, stream the source as base64 followed by an empty test input.

```bash
{
  printf '%s' 'class Main { public static void main(String[] args) { System.out.println("ok"); } }' | base64 -w0
  printf '\n\n'
} | docker run --rm -i --init --network none --memory 256m --memory-swap 256m \
    --cpus 1 --pids-limit 64 --read-only --tmpfs /tmp:rw,size=64m \
    --user 1000:1000 --cap-drop ALL --security-opt no-new-privileges \
    --log-driver none codearena-runner-java:local 1500
```

Expect a test header like `TEST 0 100 0`, a line containing `b2sK`, and `DONE`. The runtime varies. After the image build, you can also run a single JUnit case.

```bash
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#acceptsNormalizedOutputInPositionOrder' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#reportsTheFirstFailingVerdict' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#timesOutAnInfiniteLoopAndRunsTheNextTest' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#recordsCompilerDiagnosticsWithoutRunningTests' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#mapsAnUncaughtExceptionToRuntimeError' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#containsABoundedProcessExhaustionAttempt' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#blocksAnOutboundNetworkConnection' test
mvn -f judge/pom.xml '-Dtest=DockerJudgeServiceTest#truncatesExcessOutputWithoutAcceptingAMatchingPrefix' test
```

Python is also available with the `python` language code. Its runner checks syntax before running tests and applies the same timeout, output, and verdict protocol as Java. Python-specific checks can be run with:

```bash
mvn -f judge/pom.xml '-Dtest=PythonDockerJudgeServiceTest' test
```

The module uses the `com.codearena.judge` contract. It runs test cases in ascending position order in one container per submission and applies the first failing verdict. For a normally exiting test, exceeding 64 KiB of stdout yields WA and returns the retained prefix. The memory limit is the smaller of the request and 256 MiB. The overall deadline allows startup and per-test overhead, up to a five-minute ceiling. Docker failures and an overall deadline return an exception to the caller.

## Sandbox limits

- Docker containers share the Linux kernel. The Codespaces Docker-in-Docker feature uses a privileged development container. Keep the Docker socket and developer credentials away from submissions.
- The runner uses a read-only root, drops capabilities, disables networking and Docker log storage, and stages submissions in a size-limited temporary filesystem. The host workspace has no submission bind mount, and host cleanup traverses its private temporary directory without following symlinks. Abrupt JVM or host termination can leave host temporary files or a container behind.
- Tests and the runner share a container and UID. A hostile submission can tamper with in-container files, consume the shared temporary space, or leave child processes that affect later tests. The overall deadline triggers a Docker kill and forced removal attempt. A disconnected or stuck Docker daemon can prevent cleanup. Use isolated workers and stronger per-test separation before exposing the judge to hostile public workloads.
- Exit code 124 is reserved for TLE. A submission can return that code itself. If GNU `timeout` escalates to SIGKILL, it may report 137, which maps to RE. Timing and process limits depend on the engine and kernel. Repeat the spike after rebuilding the Codespace.
