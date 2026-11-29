# CodeArena_JEE
CodeArena is an online programming judge with a standalone Java judge, a Jakarta EE backend, and an Angular frontend.

## Development environment

Open the repository in a GitHub Codespace and wait for the dev container to finish building. The first build downloads Java 21, Maven, Docker, and Node.js 22. A two-core Codespace is sufficient for the judge checks. Run the Docker and Maven checks sequentially.

```bash
java -version
mvn -v
docker run --rm hello-world
```
