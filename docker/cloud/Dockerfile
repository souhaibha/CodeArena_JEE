# Stage 1: Build judge.jar + backend.war configured for runtime JDBC environment variables
FROM maven:3.9.9-eclipse-temurin-21 AS backend-build
WORKDIR /workspace

COPY pom.xml ./pom.xml
COPY judge ./judge
COPY backend ./backend

RUN sed -i 's|<server-name>127.0.0.1</server-name>|<server-name>${env.DB_HOST}</server-name>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && sed -i 's|<port-number>5434</port-number>|<port-number>${env.DB_PORT}</port-number>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && sed -i 's|<database-name>codearena</database-name>|<database-name>${env.DB_NAME}</database-name>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && sed -i 's|<user>codearena</user>|<user>${env.DB_USER}</user>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && sed -i 's|<password>codearena</password>|<password>${env.DB_PASS}</password>\n        <property><name>sslMode</name><value>${env.DB_SSL_MODE}</value></property>\n        <property><name>prepareThreshold</name><value>0</value></property>\n        <max-pool-size>10</max-pool-size>\n        <max-idle-time>60</max-idle-time>|g' backend/src/main/webapp/WEB-INF/web.xml \
 && mvn -DskipTests package

# Stage 2: Build Angular 19 production bundle
FROM node:22-alpine AS frontend-build
WORKDIR /app

COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 3: Pre-configure WildFly 34 (enable spec-descriptor property replacement + disable integrated-jaspi)
FROM quay.io/wildfly/wildfly:34.0.0.Final-jdk21 AS wildfly-base
USER root
RUN /opt/jboss/wildfly/bin/jboss-cli.sh --commands="embed-server --server-config=standalone.xml,/subsystem=undertow/application-security-domain=other:write-attribute(name=integrated-jaspi,value=false),/subsystem=ee:write-attribute(name=spec-descriptor-property-replacement,value=true),stop-embedded-server"

# Stage 4: Lean Ubuntu + JDK 21 + Python 3 + Nginx + psql runtime (Hugging Face UID 1000 compatible)
FROM eclipse-temurin:21-jdk-jammy
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 nginx postgresql-client ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd -m -u 1000 user || true

COPY --from=wildfly-base /opt/jboss/wildfly /opt/jboss/wildfly
COPY --from=backend-build /workspace/backend/target/backend.war /opt/jboss/wildfly/standalone/deployments/backend.war
COPY --from=frontend-build /app/dist/codearena-frontend/browser /usr/share/nginx/html
COPY db /app/db
COPY docker/cloud/nginx.conf.template /app/cloud/nginx.conf.template
COPY docker/cloud/entrypoint.sh /app/cloud/entrypoint.sh

# Normalize LF line endings and make runtime directories writable by non-root user (UID 1000)
RUN sed -i 's/\r$//' /app/cloud/entrypoint.sh /app/cloud/nginx.conf.template \
 && chmod +x /app/cloud/entrypoint.sh \
 && chmod -R a+rX /opt/jboss/wildfly /usr/share/nginx/html /app \
 && chmod -R a+rwX /opt/jboss/wildfly/standalone

USER 1000
ENV PORT=10000
EXPOSE 10000
ENTRYPOINT ["/app/cloud/entrypoint.sh"]
