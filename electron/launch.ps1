# Starts a helper script on its own, so that it stays alive when the app is killed.
param([string]$Script, [int]$AppId, [string]$Exe, [string]$DataDir)

$line = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`" -AppId $AppId -DataDir `"$DataDir`""
if ($Exe) { $line += " -Exe `"$Exe`"" }
Start-Process powershell.exe -WindowStyle Hidden -ArgumentList $line
