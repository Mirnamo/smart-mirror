$root=Join-Path $env:LOCALAPPDATA SmartMirror
$bridge="$root\platform-tools\adb.exe"
foreach($pair in @('18802:8082','18503:5003')){
 $ports=$pair.Split(':')
 & $bridge -P 5041 -s 127.0.0.1:5587 forward "tcp:$($ports[0])" "tcp:$($ports[1])"
}
& $bridge -P 5041 -s 127.0.0.1:5587 reverse tcp:18769 tcp:18769
$ip=(Get-NetIPConfiguration | Where-Object {$_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up'} | Select-Object -First 1).IPv4Address.IPAddress
if($ip -and !(Get-NetTCPConnection -LocalPort 18769 -State Listen -ErrorAction SilentlyContinue)){
 Start-Process (Get-Command node.exe).Source -WindowStyle Hidden -ArgumentList ('"'+$PSScriptRoot+'\Phone.cjs" '+$ip) -RedirectStandardError "$root\phone-errors.log"
}
