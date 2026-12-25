@echo off
rem Gui lenh toi engine dang chay. Vi du: paper help
java -Dstderr.encoding=UTF-8 -cp "%~dp0build\classes" dev.paperstage.cli.PaperCli %*
