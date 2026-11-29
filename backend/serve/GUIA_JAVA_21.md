# Juppi — Java 21 LTS

A base do backend é **Java 21 LTS**. O Gradle configura `sourceCompatibility`, `targetCompatibility` e `options.release = 21` para todos os compiladores Java, incluindo testes unitários e de integração. `--release 21` limita sintaxe, APIs da plataforma e formato dos arquivos `.class` ao Java 21, mesmo quando o compilador utilizado é o JDK 26.

O Docker utiliza `eclipse-temurin:21-jdk` para compilar e `eclipse-temurin:21-jre` para executar. As dependências e regras de negócio não foram trocadas.

## Máquina com JDK 21

Na pasta `backend/serve`, com `JAVA_HOME` apontando para a pasta do JDK instalado:

```powershell
java -version
javac -version
.\gradlew.bat --version
.\gradlew.bat clean test bootJar
```

O exemplo abaixo ajusta somente a janela atual do PowerShell. Substitua a pasta pela instalação real; não acrescente `bin` ao `JAVA_HOME`.

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
.\gradlew.bat --stop
.\gradlew.bat clean test bootJar
```

O JAR fica em `build/libs/serve-0.0.1-SNAPSHOT.jar`. Para executá-lo com o Java selecionado e o `.env` local configurado:

```powershell
& "$env:JAVA_HOME\bin\java.exe" -jar .\build\libs\serve-0.0.1-SNAPSHOT.jar
```

## Máquina com JDK 26

É possível manter o JDK 26 como padrão, sem alterar as variáveis de ambiente globais. Os mesmos comandos Gradle geram classes Java 21. Os testes e `bootRun` utilizam o JDK selecionado no ambiente/IDE; o requisito de compatibilidade do artefato continua sendo Java 21.

Para executar especificamente em Java 21, utilize um JRE/JDK 21 instalado em paralelo ou o Docker. A validação de compatibilidade deve incluir execução real com Java 21, além da compilação com `--release 21`.

Na IDE, alinhe a JVM do Gradle ao JDK escolhido no terminal e defina o nível de linguagem do projeto como 21, sem recursos experimentais. Use o Gradle Wrapper do repositório. Um problema de integração da IDE com o Gradle, como referência antiga a `org.gradle.util.VersionNumber`, deve ser diagnosticado separadamente; não é corrigido apenas mudando o alvo Java.

## Testes com banco

`clean test bootJar` compila, executa os testes unitários e gera o pacote. `build`/`check` também executam os testes de integração, que exigem dois bancos PostgreSQL dedicados e vazios.

No Windows, a rotina abaixo cria uma instância PostgreSQL temporária e configura esses bancos:

```powershell
.\testes\verificar.ps1
```

Se necessário, informe os caminhos reais. `-JavaHome` aceita JDK 21 ou mais recente compatível com o Gradle:

```powershell
.\testes\verificar.ps1 `
  -PostgresBin 'C:\Program Files\PostgreSQL\18\bin' `
  -JavaHome 'C:\Program Files\Java\jdk-21'
```

A rotina restaura as variáveis da janela ao terminar, compila em diretório próprio e encerra somente a instância temporária criada por ela. Não utiliza o banco do `.env` em uso. `-Offline` exige que as dependências já estejam no cache.

## Compartilhar com o grupo

Envie a pasta `backend/serve` atualizada, incluindo `build.gradle`, `Dockerfile`, Wrapper, `src`, `testes` e os guias. Exclua `.env`, `.gradle` e `build`. Cada integrante mantém sua própria configuração do banco.

A atualização dos fontes não reinicia um processo já iniciado. Recompile pelo procedimento habitual antes de iniciar a nova versão. Não há migração de banco nesta alteração de compatibilidade.

Referências: [compilação e toolchains do Gradle](https://docs.gradle.org/current/userguide/toolchains.html), [requisitos do Spring Boot](https://docs.spring.io/spring-boot/4.1/system-requirements.html).
