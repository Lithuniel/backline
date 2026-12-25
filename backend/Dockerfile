FROM eclipse-temurin:25-jdk-alpine@sha256:22edbb1021420ae6e248519d1af07577742314d67d4c60fcbb2e285b7e47fa78 AS build
WORKDIR /workspace
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -ntp dependency:go-offline
COPY src/main/ src/main/
RUN ./mvnw -B -ntp package -Dmaven.test.skip=true \
    && java -Djarmode=tools -jar target/backline-*.jar extract --destination target/app \
    && mv target/app/backline-*.jar target/app/backline.jar

FROM eclipse-temurin:25-jre-alpine@sha256:69c2a26e9894016e274c880fa542956d005b3755f84db765145185e87405bd89
RUN apk upgrade --no-cache \
    && addgroup -S -g 10001 backline \
    && adduser -S -D -H -u 10001 -G backline backline \
    && install -d -o backline -g backline -m 750 /data/storage
WORKDIR /app
COPY --from=build /workspace/target/app/lib/ lib/
COPY --from=build /workspace/target/app/backline.jar ./
ENV STORAGE_PATH=/data/storage
USER backline
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "backline.jar"]
