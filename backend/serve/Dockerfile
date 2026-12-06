# --- ETAPA 1: Build da aplicação usando Gradle ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copia os arquivos de configuração do Gradle e o código fonte
COPY build.gradle settings.gradle gradlew ./
COPY gradle gradle
COPY src src

# Compila e empacota a aplicação gerando o arquivo .jar
RUN sed -i 's/\r$//' ./gradlew && chmod +x ./gradlew && ./gradlew --no-daemon test bootJar

# --- ETAPA 2: Execução com a mesma versão Java do build ---
FROM eclipse-temurin:21-jre
WORKDIR /app

# Copia o arquivo .jar gerado na etapa anterior
COPY --from=build /app/build/libs/serve-0.0.1-SNAPSHOT.jar app.jar

# Expõe a porta padrão da aplicação
EXPOSE 8082

# Comando para iniciar a aplicação
ENTRYPOINT ["java", "-jar", "app.jar"]
