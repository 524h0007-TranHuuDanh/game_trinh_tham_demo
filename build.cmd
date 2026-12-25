@echo off
rem Bien dich engine bang JDK co san, khong can tai them thu vien.
setlocal
cd /d "%~dp0"
if not exist build\classes mkdir build\classes
dir /s /b src\main\java\*.java > build\sources.txt
powershell -NoProfile -Command "(Get-Content build\sources.txt) | ForEach-Object { '\"' + $_.Replace('\','/') + '\"' } | Set-Content -Encoding ascii build\sources.txt"
javac -J-Xmx2g -proc:none -encoding UTF-8 -Xlint:all -d build\classes @build\sources.txt || exit /b 1
rem /mir: file da xoa o src thi build cung khong con
robocopy src\main\resources build\classes /e /njh /njs /ndl /nfl /np > nul
robocopy src\main\resources\web build\classes\web /mir /njh /njs /ndl /nfl /np > nul
if errorlevel 8 exit /b 1
echo Da bien dich xong.
