#Requires -Version 5.1
# ============================================================
# 广西规划馆文创商城 - Windows PowerShell 一键启动脚本
# 用法: .\scripts\start.ps1
# ============================================================

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "广西规划馆文创商城 - 启动脚本 (PowerShell)" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# --- 检查 Node.js ---
try {
    $nodeVersion = node -v 2>$null
    Write-Host "[OK] Node.js 版本: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Node.js 未安装或不在 PATH 中" -ForegroundColor Red
    Write-Host "  下载地址: https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

try {
    $npmVersion = npm -v 2>$null
    Write-Host "[OK] npm 版本: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] npm 未安装" -ForegroundColor Red
    exit 1
}

# --- 检查 Docker ---
$dockerAvailable = $false
try {
    $dockerVersion = docker --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        $dockerAvailable = $true
        Write-Host "[OK] Docker: $dockerVersion" -ForegroundColor Green
    }
} catch { }

if ($dockerAvailable) {
    try {
        $composeVersion = docker compose version 2>$null
        Write-Host "[OK] Docker Compose: $composeVersion" -ForegroundColor Green
    } catch { }
} else {
    Write-Host "[WARN] Docker 不可用，跳过数据库启动" -ForegroundColor Yellow
    Write-Host "  请手动启动 MySQL (localhost:3306) 和 Redis (localhost:6379)" -ForegroundColor Yellow
}

# --- 启动数据库 ---
if ($dockerAvailable) {
    Write-Host ""
    Write-Host "启动 Docker 服务 (MySQL + Redis)..." -ForegroundColor Cyan
    Push-Location $ProjectRoot
    docker compose up -d mysql redis
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[WARN] Docker Compose 启动失败，请检查 Docker Desktop 是否运行" -ForegroundColor Yellow
    } else {
        Write-Host "[OK] MySQL 和 Redis 已启动" -ForegroundColor Green

        # 等待 MySQL 就绪
        Write-Host "等待 MySQL 就绪..." -ForegroundColor Cyan
        $retries = 0
        $maxRetries = 30
        while ($retries -lt $maxRetries) {
            $result = docker exec creative_mall_mysql mysqladmin ping -h localhost 2>$null
            if ($LASTEXITCODE -eq 0) {
                Write-Host "[OK] MySQL 已就绪" -ForegroundColor Green
                break
            }
            $retries++
            Start-Sleep -Seconds 2
        }
        if ($retries -ge $maxRetries) {
            Write-Host "[WARN] MySQL 启动超时，请稍后手动检查" -ForegroundColor Yellow
        }
    }
    Pop-Location
}

# --- 安装依赖 ---
function Install-Dependencies {
    param(
        [string]$Name,
        [string]$Path
    )
    Write-Host ""
    Write-Host "[$Name] 检查依赖..." -ForegroundColor Cyan
    Push-Location $Path
    if (-not (Test-Path "node_modules")) {
        Write-Host "  安装依赖..." -ForegroundColor Cyan
        npm install
        if ($LASTEXITCODE -ne 0) {
            Write-Host "[ERROR] [$Name] 依赖安装失败" -ForegroundColor Red
            Pop-Location
            exit 1
        }
        Write-Host "[OK] [$Name] 依赖安装完成" -ForegroundColor Green
    } else {
        Write-Host "[OK] [$Name] 依赖已存在" -ForegroundColor Green
    }
    Pop-Location
}

Install-Dependencies -Name "后端" -Path (Join-Path $ProjectRoot "creative-mall-server")
Install-Dependencies -Name "前端" -Path (Join-Path $ProjectRoot "creative-mall")
Install-Dependencies -Name "CMS"  -Path (Join-Path $ProjectRoot "creative-mall-cms")

# --- 生成 Prisma Client ---
Write-Host ""
Write-Host "[后端] 生成 Prisma Client..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectRoot "creative-mall-server")
npm run prisma:generate
Pop-Location

# --- 完成 ---
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "初始化完成！" -ForegroundColor Green
Write-Host ""
Write-Host "启动服务命令：" -ForegroundColor White
Write-Host "  后端:  cd creative-mall-server && npm run dev" -ForegroundColor Yellow
Write-Host "  前端:  cd creative-mall && npm run dev:h5" -ForegroundColor Yellow
Write-Host "  CMS:   cd creative-mall-cms && npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "或在新终端窗口中分别运行以上命令。" -ForegroundColor White
Write-Host "==========================================" -ForegroundColor Cyan
