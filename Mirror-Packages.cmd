@echo off
setlocal
set "PATH=%PATH%;%ProgramFiles%\Git\usr\bin"
set "PYTHONUTF8=1"
if "%~1"=="" (
  "%LOCALAPPDATA%\SmartMirror\manager\Scripts\mmpm.exe" list --installed
) else (
  "%LOCALAPPDATA%\SmartMirror\manager\Scripts\mmpm.exe" %*
)
