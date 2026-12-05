# Copies Bible Ever backups off Arcellite onto this PC (the independent copy), checks each one's SHA256SUMS,
# and makes the copies readable by this Windows account only (each one holds the install's .env secrets).
# Only backups this PC doesn't have yet are copied; nothing on the server is changed or deleted.
# It talks to backup-serve.sh on the server, which is all the backup key may run (see README, "Backups").
#   powershell -NoProfile -File pull-backup.ps1                       (the backup key: Host arcellite-backup)
#   powershell -NoProfile -File pull-backup.ps1 -HostAlias arcellite -Prefix 'sh /opt/docker/bibleever/backup-serve.sh'
param([string]$Dest = 'E:\bibleever-selfhost\backups', [int]$Keep = 7, [string]$HostAlias = 'arcellite-backup', [string]$Prefix = '')
$ErrorActionPreference = 'Stop'
$ssh = 'C:\Windows\System32\OpenSSH\ssh.exe'
function Remote([string]$cmd) { if ($Prefix) { "$Prefix $cmd" } else { $cmd } }
New-Item -ItemType Directory -Force $Dest | Out-Null
& icacls $Dest /inheritance:r /grant:r "${env:USERNAME}:(OI)(CI)F" | Out-Null
$remote = & $ssh -o BatchMode=yes $HostAlias (Remote 'list')
if ($LASTEXITCODE -ne 0) { throw "could not list the backups on $HostAlias" }
foreach ($name in $remote) {
  if ($name -notmatch '^20\d\d-\d\d-\d\dT\d\d-\d\d-\d\dZ$') { continue }
  $local = Join-Path $Dest $name
  if (Test-Path (Join-Path $local 'SHA256SUMS.ok')) { continue }
  $tmp = "$local.partial"; $tar = "$local.tar"
  if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
  # cmd's redirection keeps the tar stream byte for byte (PowerShell 5.1's would re-encode it)
  & cmd /c "`"$ssh`" -o BatchMode=yes $HostAlias $(Remote "get $name") > `"$tar`""
  if ($LASTEXITCODE -ne 0) { throw "copy of $name failed" }
  New-Item -ItemType Directory $tmp | Out-Null
  & tar -xf $tar -C $tmp; if ($LASTEXITCODE -ne 0) { throw "unpacking $name failed" }
  Remove-Item $tar
  foreach ($line in Get-Content (Join-Path $tmp 'SHA256SUMS')) {
    $want, $file = $line -split '\s+', 2
    $got = (Get-FileHash -Algorithm SHA256 (Join-Path $tmp $file.TrimStart('*'))).Hash.ToLower()
    if ($got -ne $want) { throw "checksum mismatch in $name : $file" }
  }
  Rename-Item $tmp $local
  Set-Content (Join-Path $local 'SHA256SUMS.ok') (Get-Date -Format o)
  Write-Output "pulled and verified $name ($('{0:N1}' -f ((Get-ChildItem $local | Measure-Object Length -Sum).Sum / 1MB)) MB)"
}
Get-ChildItem $Dest -Directory | Where-Object Name -match '^20' | Sort-Object Name -Descending | Select-Object -Skip $Keep | Remove-Item -Recurse -Force
Write-Output "backups on this PC: $((Get-ChildItem $Dest -Directory | Where-Object Name -match '^20').Count) in $Dest"
