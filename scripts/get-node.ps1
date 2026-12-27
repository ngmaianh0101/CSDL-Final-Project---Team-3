# Tai ban Node.js 22 chay truc tiep (khong can cai dat) vao thu muc .node
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "arm64" } else { "x64" }
$base = "https://nodejs.org/dist/latest-v22.x"
$line = (Invoke-WebRequest "$base/SHASUMS256.txt" -UseBasicParsing).Content -split "`n" | Where-Object { $_ -match "win-$arch\.zip$" } | Select-Object -First 1
$hash, $file = $line.Trim() -split "\s+"
Invoke-WebRequest "$base/$file" -OutFile $file -UseBasicParsing
if ((Get-FileHash $file -Algorithm SHA256).Hash -ne $hash) { Remove-Item $file; throw "File tai ve bi loi, hay chay lai." }
Expand-Archive $file -DestinationPath . -Force
if (Test-Path .node) { Remove-Item .node -Recurse -Force }
Rename-Item ($file -replace "\.zip$", "") .node
Remove-Item $file
