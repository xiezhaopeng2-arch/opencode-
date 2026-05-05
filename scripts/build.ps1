#Requires -Version 5.1
# ============================================================
# 广西规划馆文创商城 - Windows PowerShell 构建脚本
# 用法: .\scripts\build.ps1
# ============================================================

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$exitCode = 0

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "广西规划馆文创商城 - 构建脚本 (PowerShell)" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# --- 构建后端 ---
Write-Host ""
Write-Host "[1/3] 构建后端 (creative-mall-server)..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectRoot "creative-mall-server")

# 确保 Prisma Client 已生成
Write-Host "  生成 Prisma Client..." -ForegroundColor Cyan
npm run prisma:generate
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Prisma Client 生成失败" -ForegroundColor Red
    $exitCode = 1
} else {
    # 执行 TypeScript 编译
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] 后端构建失败" -ForegroundColor Red
        $exitCode = 1
    } else {
        Write-Host "[OK] 后端构建完成 -> dist/" -ForegroundColor Green
    }
}
Pop-Location

# --- 构建前端 H5 ---
Write-Host ""
Write-Host "[2/3] 构建前端 H5 (creative-mall)..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectRoot "creative-mall")
npm run build:h5
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] 前端 H5 构建失败" -ForegroundColor Red
    $exitCode = 1
} else {
    Write-Host "[OK] 前端 H5 构建完成 -> dist/build/h5/" -ForegroundColor Green
}
Pop-Location

# --- 构建 CMS ---
Write-Host ""
Write-Host "[3/3] 构建 CMS (creative-mall-cms)..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectRoot "creative-mall-cms")
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] CMS 构建失败" -ForegroundColor Red
    $exitCode = 1
} else {
    Write-Host "[OK] CMS 构建完成 -> dist/" -ForegroundColor Green
}
Pop-Location

# --- 汇总 ---
Write-Host ""
if ($exitCode -eq 0) {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "全部构建成功！" -ForegroundColor Green
    Write-Host "==========================================" -ForegroundColor Cyan
} else {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "部分构建失败，请检查上方错误信息" -ForegroundColor Red
    Write-Host "==========================================" -ForegroundColor Cyan
}

exit $exitCode
