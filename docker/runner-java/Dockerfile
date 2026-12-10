FROM eclipse-temurin:21-jdk-jammy

RUN groupadd --gid 1000 judge \
    && useradd --uid 1000 --gid 1000 --no-create-home --shell /usr/sbin/nologin judge \
    && ln -s /tmp/codearena-work /work
COPY run.sh /usr/local/bin/codearena-run
RUN sed -i 's/\r$//' /usr/local/bin/codearena-run \
    && chmod 0555 /usr/local/bin/codearena-run

USER 1000:1000
ENTRYPOINT ["/usr/local/bin/codearena-run"]
