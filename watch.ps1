Set-Location $PSScriptRoot
while ($true) {
  if (git status --porcelain) {
    git add -A
    git commit -m "wip $(Get-Date -Format 'HH:mm:ss')" | Out-Null
    git push | Out-Null
    Write-Host "pushed $(Get-Date -Format 'HH:mm:ss')"
  }
  Start-Sleep -Seconds 5
}