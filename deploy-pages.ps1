# Публикация AYLAN на GitHub Pages: https://yulianserpokryl.github.io/aylan/
# Запуск из папки проекта:  powershell -ExecutionPolicy Bypass -File .\deploy-pages.ps1
# Собирает статическую версию (без серверного ИИ) во временной папке и выкладывает её в ветку gh-pages.

$ErrorActionPreference = "Stop"
$project = $PSScriptRoot
$work = Join-Path $env:TEMP "aylan-pages-build"
$env:Path = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;" + $env:Path

Write-Host "1/4 Копирую проект..."
if (Test-Path $work) { Remove-Item -Recurse -Force $work }
New-Item -ItemType Directory $work | Out-Null
Get-ChildItem $project -Force | Where-Object { $_.Name -notin @("node_modules", ".next", ".git", "out", ".env.local") } |
  Copy-Item -Destination $work -Recurse -Force
Remove-Item -Recurse -Force (Join-Path $work "app\api")   # серверные API на Pages не работают

Write-Host "2/4 Устанавливаю зависимости..."
Push-Location $work
npm.cmd ci --no-audit --no-fund | Out-Null

Write-Host "3/4 Собираю статический сайт..."
$env:GITHUB_PAGES = "true"; $env:NEXT_PUBLIC_NO_AI = "true"
npm.cmd run build
New-Item -ItemType File (Join-Path $work "out\.nojekyll") -Force | Out-Null

Write-Host "4/4 Публикую в ветку gh-pages..."
$remote = (git -C $project remote get-url origin)
Set-Location (Join-Path $work "out")
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C $project config user.name)" -c user.email="$(git -C $project config user.email)" commit -q -m "Deploy AYLAN to GitHub Pages"
git push -q --force $remote gh-pages
Pop-Location

Write-Host "Готово: https://yulianserpokryl.github.io/aylan/ (обновится через 1-2 минуты)"
