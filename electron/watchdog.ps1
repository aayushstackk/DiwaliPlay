# Waits for the app to end and starts it again, unless it was closed with the passcode.
param([int]$AppId, [string]$Exe, [string]$DataDir, [int]$MaxRestarts = 5)

function Test-KioskOn {
  try { (Get-Content (Join-Path $DataDir 'kiosk.json') -Raw -ErrorAction Stop | ConvertFrom-Json).enabled -eq $true }
  catch { $false }
}

while (Get-Process -Id $AppId -ErrorAction SilentlyContinue) {
  if (-not (Test-KioskOn)) { return }
  Start-Sleep -Seconds 1
}
if (-not (Test-KioskOn)) { return }
if (Test-Path (Join-Path $DataDir 'clean-exit')) { return }

# Stop if the app keeps crashing: at most $MaxRestarts restarts in 5 minutes.
$log = Join-Path $DataDir 'restarts.txt'
$cutoff = (Get-Date).AddMinutes(-5)
$recent = @(Get-Content $log -ErrorAction SilentlyContinue | Where-Object { [datetime]$_ -gt $cutoff })
if ($recent.Count -ge $MaxRestarts) { return }
$recent + (Get-Date).ToString('o') | Set-Content $log

Start-Sleep -Seconds 2
Start-Process -FilePath $Exe
