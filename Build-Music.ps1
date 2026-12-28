$w=$PSScriptRoot
Set-Location "$env:LOCALAPPDATA\SmartMirror"
function vmadb { & .\platform-tools\adb.exe -P 5041 -s 127.0.0.1:5587 @args }
if((vmadb shell getprop ro.boot.qemu.avd_name) -ne 'MusicPlay'){throw 'Start MusicPlay first.'}
$bt="$PWD\android-14";$jar="$PWD\android-13\android.jar"; $src="$w\MirrorMusic"; New-Item -ItemType Directory -Force classes | Out-Null
& "$bt\aapt2.exe" link -I $jar --manifest "$src\AndroidManifest.xml" -o music-raw.apk
if($LASTEXITCODE){throw "Build failed"}
javac --release 8 -cp $jar -d classes "$src\Main.java" "$src\Bridge.java"
if($LASTEXITCODE){throw "Build failed"}
jar cf music.jar -C classes .
if($LASTEXITCODE){throw "Build failed"}
java -cp r8.jar com.android.tools.r8.D8 --lib $jar --min-api 26 music.jar
if($LASTEXITCODE){throw "Build failed"}
if($LASTEXITCODE){throw "dex"}
& "$bt\aapt.exe" add music-raw.apk classes.dex
if($LASTEXITCODE){throw "Build failed"}
& "$bt\zipalign.exe" -f 4 music-raw.apk aligned.apk
if($LASTEXITCODE){throw "Build failed"}
if(!(Test-Path music-test.jks)){throw 'Original emulator signing key missing'}
java -jar "$bt\lib\apksigner.jar" sign --ks music-test.jks --ks-pass env:MIRROR_KEYSTORE_PASSWORD --out "$src\MirrorMusic.apk" aligned.apk
if($LASTEXITCODE){throw "Build failed"}
vmadb install -r "$src\MirrorMusic.apk"; vmadb shell am start -n local.mirror.music/.Main
