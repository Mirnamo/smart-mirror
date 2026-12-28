$ErrorActionPreference="Stop"
$d=Join-Path $env:LOCALAPPDATA "SmartMirror"
Set-Location $d
$env:ANDROID_HOME=$d
$env:ANDROID_SDK_ROOT=$d
$env:ANDROID_AVD_HOME="$d\avd"
$env:ANDROID_USER_HOME="$d\user"
$env:ADB_SERVER_PORT=5041
$adb="$d\platform-tools\adb.exe"
function Invoke-MirrorDevice { & $adb -P 5041 -s 127.0.0.1:5587 @args }
& $adb -P 5041 start-server
if(!(Get-NetTCPConnection -LocalPort 5587 -State Listen -ErrorAction SilentlyContinue)){
 Write-Host 'Starting MusicPlay. The first boot may take several minutes.'
 $front=if((& "$d\emulator\emulator.exe" -webcam-list 2>&1 | Out-String) -match 'webcam0'){'webcam0'}else{'none'}
 Start-Process "$d\emulator\emulator.exe" -ArgumentList "-avd MusicPlay -port 5586 -no-snapshot -no-boot-anim -gpu swiftshader -feature -Vulkan -cores 4 -camera-back none -camera-front $front" -RedirectStandardOutput "$d/musicboot.log" -RedirectStandardError "$d/musicerr.log"
}
function Test-AndroidReady {
 # Windows PowerShell 5 treats adb's temporary offline stderr as a terminating error.
 $ErrorActionPreference='Continue'
 return (Invoke-MirrorDevice shell getprop sys.boot_completed 2>$null) -eq '1'
}
for($i=0;$i -lt 90;$i++){
 & $adb -P 5041 connect 127.0.0.1:5587 | Out-Null
 if(Test-AndroidReady){break}
 Start-Sleep 3
}
if($i -eq 90){throw "Android did not start. Check $d\musicerr.log"}
if((Invoke-MirrorDevice shell getprop ro.boot.qemu.avd_name) -ne 'MusicPlay'){throw 'Check emulator name and port 5587.'}
Invoke-MirrorDevice reverse tcp:18768 tcp:18768
if(!(Get-NetTCPConnection -LocalPort 18768 -State Listen -ErrorAction SilentlyContinue)){
 Start-Process "$d\smai\Scripts\python.exe" -ArgumentList ('"'+$PSScriptRoot+'\SmaiBridge.py"') -WindowStyle Hidden -RedirectStandardError "$d\smai-error.log"
}
& "$PSScriptRoot\Start-Phone.ps1"
function Test-MirrorPage {
 Invoke-MirrorDevice shell 'run-as com.termux files/usr/bin/curl -fs --max-time 3 http://localhost:8080/ -o /dev/null'
 return $LASTEXITCODE -eq 0
}
Invoke-MirrorDevice shell input keyevent 82
if(!(Test-MirrorPage)){
 Write-Host 'Starting MagicMirror in Termux...'
 Invoke-MirrorDevice shell am start -n com.termux/.app.TermuxActivity
 Start-Sleep 2
 $server='export PREFIX=/data/data/com.termux/files/usr HOME=/data/data/com.termux/files/home PATH=/data/data/com.termux/files/usr/bin:/system/bin TMPDIR=/data/data/com.termux/files/usr/tmp; cd files/home/MagicMirror && node --run server >../lab.log 2>&1'
 $server | Set-Content -NoNewline -Encoding ascii "$d\mirror-start.txt"
 Start-Process $adb -WindowStyle Hidden -ArgumentList '-P 5041 -s 127.0.0.1:5587 shell -T run-as com.termux /system/bin/sh' -RedirectStandardInput "$d\mirror-start.txt"
 for($i=0;$i -lt 45;$i++){
   Start-Sleep 2
   if(Test-MirrorPage){break}
 }
 if($i -eq 45){throw 'Server failed. Check ~/lab.log in Termux.'}
 Invoke-MirrorDevice shell am start -n com.apple.android.music/.common.MainActivity
 Start-Sleep 10
}
Invoke-MirrorDevice shell am start -a android.intent.action.VIEW -d http://localhost:8080/ com.android.chrome

