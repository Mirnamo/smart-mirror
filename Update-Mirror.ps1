$w=$PSScriptRoot
Set-Location "$env:LOCALAPPDATA\SmartMirror"
function vmadb { & .\platform-tools\adb.exe -P 5041 -s 127.0.0.1:5587 @args }
if((vmadb shell getprop ro.boot.qemu.avd_name) -ne 'MusicPlay'){throw 'Start MusicPlay first.'}
vmadb push "$w\MirrorLab.js" /data/local/tmp/; if($LASTEXITCODE){throw "Push failed"}; vmadb shell 'cat /data/local/tmp/MirrorLab.js | run-as com.termux /system/bin/sh -c "cat > files/home/MagicMirror/modules/MirrorLab/MirrorLab.js"'
if($LASTEXITCODE){throw "Update failed"}
vmadb push "$w\Studio.js" /data/local/tmp/; if($LASTEXITCODE){throw "Push failed"}; vmadb shell 'cat /data/local/tmp/Studio.js | run-as com.termux /system/bin/sh -c "cat > files/home/MagicMirror/modules/MirrorLab/Studio.js"'
if($LASTEXITCODE){throw "Update failed"}
vmadb push "$w\qrcode.js" /data/local/tmp/; if($LASTEXITCODE){throw "Push failed"}; vmadb shell 'cat /data/local/tmp/qrcode.js | run-as com.termux /system/bin/sh -c "cat > files/home/MagicMirror/modules/MirrorLab/qrcode.js"'
if($LASTEXITCODE){throw "Update failed"}
