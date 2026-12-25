@echo off
setlocal
cd /d "%~dp0"
call "%~dp0build.cmd" || exit /b 1
if not exist build\tests mkdir build\tests
javac -encoding UTF-8 -cp build\classes -d build\tests src\test\java\dev\paperstage\*.java src\test\java\dev\paperstage\actor\behavior\*.java || exit /b 1
java -Dstdout.encoding=UTF-8 -cp build\classes;build\tests dev.paperstage.EngineTests
