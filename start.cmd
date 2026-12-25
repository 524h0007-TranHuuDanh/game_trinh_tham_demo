@echo off
rem Bien dich roi chay engine, mo http://localhost:8090
setlocal
cd /d "%~dp0"
call "%~dp0build.cmd" || exit /b 1
java -Xms64m -Xmx1g -XX:+UseG1GC -XX:MinHeapFreeRatio=10 -XX:MaxHeapFreeRatio=30 -XX:G1PeriodicGCInterval=30000 -Dproject="%~dp0." -cp build\classes dev.paperstage.App
