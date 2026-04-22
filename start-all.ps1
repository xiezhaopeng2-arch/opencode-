# 广西规划馆文创商城 - 一键启动

$projectRoot = "D:\规划馆实习\文创商城开发\opencode开发6"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "广西规划馆文创商城 - 一键启动" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/3] 启动后端服务 (localhost:3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\creative-mall-server'; npm run dev" -Verb RunAs

Start-Sleep -Seconds 8

Write-Host "[2/3] 启动前端H5 (localhost:8080)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\creative-mall'; npm run dev:h5" -Verb RunAs

Write-Host "[3/3] 启动CMS后台 (localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\creative-mall-cms'; npm run dev" -Verb RunAs

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "启动完成！" -ForegroundColor Green
Write-Host "- 后端: http://localhost:3000" -ForegroundColor Green
Write-Host "- 前端: http://localhost:8080" -ForegroundColor Green
Write-Host "- CMS:  http://localhost:5173" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green