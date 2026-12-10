FROM python:3.13-slim-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends bash coreutils \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 judge \
    && useradd --uid 1000 --gid 1000 --no-create-home --shell /usr/sbin/nologin judge \
    && ln -s /tmp/codearena-work /work
COPY run.sh /usr/local/bin/codearena-python-run
RUN sed -i 's/\r$//' /usr/local/bin/codearena-python-run \
    && chmod 0555 /usr/local/bin/codearena-python-run

USER 1000:1000
ENTRYPOINT ["/usr/local/bin/codearena-python-run"]
