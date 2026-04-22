Write-Host "========================================" -ForegroundColor Cyan
Write-Host "广西规划馆文创商城端口配置测试脚本" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. 检查端口配置文件..." -ForegroundColor Yellow
Write-Host ""

Write-Host "后端端口配置 (creative-mall-server/.env):" -ForegroundColor Green
Get-Content "creative-mall-server\.env" | Select-String "PORT="
Write-Host ""

Write-Host "CMS端口配置 (creative-mall-cms/vite.config.ts):" -ForegroundColor Green
Get-Content "creative-mall-cms\vite.config.ts" | Select-String "port:"
Write-Host ""

Write-Host "CMS代理配置 (creative-mall-cms/vite.config.ts):" -ForegroundColor Green
Get-Content "creative-mall-cms\vite.config.ts" | Select-String "target:"
Write-Host ""

Write-Host "前端端口配置 (creative-mall/vite.config.ts):" -ForegroundColor Green
Get-Content "creative-mall\vite.config.ts" | Select-String "port:"
Write-Host ""

Write-Host "2. 检查端口占用情况..." -ForegroundColor Yellow
Write-Host ""

Write-Host "检查3000端口:" -ForegroundColor Green
$port3000 = netstat -ano | findstr ":3000" | findstr "LISTENING"
if ($port3000) {
    Write-Host "3000端口被占用: $port3000" -ForegroundColor Red
} else {
    Write-Host "3000端口未被占用" -ForegroundColor Green
}
Write-Host ""

Write-Host "检查8080端口:" -ForegroundColor Green
$port8080 = netstat -ano | findstr ":8080" | findstr "LISTENING"
if ($port8080) {
    Write-Host "8080端口被占用: $port8080" -ForegroundColor Red
} else {
    Write-Host "8080端口未被占用" -ForegroundColor Green
}
Write-Host ""

Write-Host "检查5173端口:" -ForegroundColor Green
$port5173 = netstat -ano | findstr ":5173" | findstr "LISTENING"
if ($port5173) {
    Write-Host "5173端口被占用: $port5173" -ForegroundColor Red
} else {
    Write-Host "5173端口未被占用" -ForegroundColor Green
}
Write-Host ""

Write-Host "3. 检查Docker服务状态..." -ForegroundColor Yellow
docker-compose ps
Write-Host ""

Write-Host "4. 端口配置验证完成" -ForegroundColor Cyan
Write-Host ""
Write-Host "预期端口分配:" -ForegroundColor White
Write-Host "- 后端服务: 3000" -ForegroundColor White
Write-Host "- 前端服务: 8080" -ForegroundColor White
Write-Host "- CMS服务: 5173" -ForegroundColor White
Write-Host "- MySQL: 3306" -ForegroundColor White
Write-Host "- Redis: 6379" -ForegroundColor White
Write-Host ""
Write-Host "如果所有端口配置正确且未被占用，说明修复成功。" -ForegroundColor Green