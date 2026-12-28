$ErrorActionPreference="Stop"
$root=Join-Path $env:LOCALAPPDATA SmartMirror
$adb="$root\platform-tools\adb.exe"
$deviceArgs=@("-P","5041","-s","127.0.0.1:5587")
if((& $adb @deviceArgs shell getprop ro.boot.qemu.avd_name) -ne "MusicPlay"){throw "Start MusicPlay first."}
Push-Location "$root\addons\suite"
try {
 if(!(Test-Path ../connections.json)){throw "Read Suite.md and create addons/connections.json first."}
 node "$PSScriptRoot\MirrorSuite.cjs"
 if($LASTEXITCODE){throw "Configuration generation failed"}
 node --check ../suite-config.js
 if($LASTEXITCODE){throw "Invalid config"}
 function Send-PrivateFile($source,$target) {
   $shell="-P 5041 -s 127.0.0.1:5587 shell -T run-as com.termux /system/bin/sh -c `"'umask 077 && cat > $target.new && test -s $target.new && mv $target.new $target'`""
   $process=New-Object System.Diagnostics.Process
   $process.StartInfo.FileName=$adb
   $process.StartInfo.Arguments=$shell
   $process.StartInfo.UseShellExecute=$false
   $process.StartInfo.CreateNoWindow=$true
   $process.StartInfo.RedirectStandardInput=$true
   $bytes=[IO.File]::ReadAllBytes((Resolve-Path $source).Path)
   [void]$process.Start()
   try { $process.StandardInput.BaseStream.Write($bytes,0,$bytes.Length) }
   finally { $process.StandardInput.BaseStream.Close() }
   $process.WaitForExit()
   if($process.ExitCode){throw "Could not send configuration"}
 }
 Send-PrivateFile ../connections.json files/home/connections.json
 Send-PrivateFile ../suite-config.js files/home/MagicMirror/config/config.js
 Write-Host "Close MusicPlay and launch Start-Mirror.cmd again."
} finally { Pop-Location }


