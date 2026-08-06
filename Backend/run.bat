@echo off
set "JAVA_HOME=C:\Program Files\Java\jdk-25.0.3"
set "PATH=%JAVA_HOME%\bin;%PATH%"
call mvnw.cmd spring-boot:run -DskipTests
