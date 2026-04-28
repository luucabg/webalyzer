$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist"
$zip = Join-Path $dist "webalyzer.zip"
New-Item -ItemType Directory -Force -Path $dist | Out-Null
if (Test-Path $zip) {
  Remove-Item $zip -Force
}

$extensionRoots = @("assets", "src")
$extensionFiles = @("manifest.json", "popup.html", "sidepanel.html")

$files = Get-ChildItem -Path $root -Recurse -File | Where-Object {
  $relative = $_.FullName.Substring($root.Length).TrimStart("\", "/")
  $top = ($relative -split "[\\/]")[0]
  if ($extensionFiles -contains $relative) { return $true }
  if ($extensionRoots -contains $top) { return $true }
  return $false
}

$temp = Join-Path $env:TEMP ("webalyzer-pack-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $temp | Out-Null
foreach ($file in $files) {
  $relative = $file.FullName.Substring($root.Length).TrimStart("\", "/")
  $target = Join-Path $temp $relative
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
  Copy-Item -LiteralPath $file.FullName -Destination $target
}

Compress-Archive -Path (Join-Path $temp "*") -DestinationPath $zip -Force
Remove-Item -LiteralPath $temp -Recurse -Force
Write-Host "Created $zip"
