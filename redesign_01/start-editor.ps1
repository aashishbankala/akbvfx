$siteDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$editorAddress = 'http://127.0.0.1:4173/projects.html'
$infoAddress = 'http://127.0.0.1:4173/api/editor/info'
$ready = $false
try {
  $info = Invoke-RestMethod -Uri $infoAddress -TimeoutSec 1
  $ready = $info.siteDirectory -eq $siteDirectory
} catch {
  $ready = $false
}
if (-not $ready) {
  $nodePath = (Get-Command node -ErrorAction Stop).Source
  Start-Process -FilePath $nodePath -ArgumentList 'editor-server.js' -WorkingDirectory $siteDirectory -WindowStyle Hidden
  for ($attempt = 0; $attempt -lt 15; $attempt++) {
    Start-Sleep -Milliseconds 200
    try {
      $info = Invoke-RestMethod -Uri $infoAddress -TimeoutSec 1
      if ($info.siteDirectory -eq $siteDirectory) { $ready = $true; break }
    } catch { }
  }
}
if (-not $ready) { throw 'The local editor service could not start on port 4173.' }
Start-Process $editorAddress
