FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml ./pom.xml
COPY judge ./judge
COPY backend ./backend

# Point the portable web.xml datasource to the Compose 'db:5432' service inside the container build
RUN sed -i 's|<server-name>127.0.0.1</server-name>|<server-name>db</server-name>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && sed -i 's|<port-number>5434</port-number>|<port-number>5432</port-number>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && mvn -DskipTests package

FROM docker:27-cli AS dockercli

FROM quay.io/wildfly/wildfly:34.0.0.Final-jdk21
USER root
COPY --from=dockercli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=build /workspace/backend/target/backend.war /opt/jboss/wildfly/standalone/deployments/backend.war
RUN /opt/jboss/wildfly/bin/jboss-cli.sh --commands="embed-server --server-config=standalone.xml,/subsystem=undertow/application-security-domain=other:write-attribute(name=integrated-jaspi,value=false),stop-embedded-server" \
 && chown -R jboss:jboss /opt/jboss/wildfly/standalone/

# Note (Section 3.3): WildFly runs with access to the mounted Docker socket to spawn isolated runner containers.
EXPOSE 8080
CMD ["/opt/jboss/wildfly/bin/standalone.sh", "-b", "0.0.0.0"]
