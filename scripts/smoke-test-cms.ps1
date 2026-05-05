# CMS Smoke 检查脚本
$BASE_URL = $env:CMS_BASE_URL ?? "http://localhost:3001"
$FAIL_COUNT = 0

function Test-Endpoint {
    param($Url, $Name)
    
    try {
        $response = Invoke-WebRequest -Uri $Url -Method Head -TimeoutSec 5 -UseBasicParsing -ErrorAction SilentlyContinue
        $status = $response.StatusCode
        if ($status -eq 200) {
            Write-Host "✓ $Name ($status)" -ForegroundColor Green
            return $true
        } else {
            Write-Host "✗ $Name 失败 ($status)" -ForegroundColor Red
        }
    } catch {
        Write-Host "✗ $Name 无法连接" -ForegroundColor Red
    }
    $script:FAIL_COUNT++
    return $false
}

Write-Host "=== CMS Smoke 检查 ===" -ForegroundColor Cyan
Write-Host "目标: $BASE_URL" 
Write-Host ""

Write-Host "--- 页面加载检查 ---" -ForegroundColor Yellow
Test-Endpoint "$BASE_URL/" "首页"
Test-Endpoint "$BASE_URL/dashboard" "仪表盘"
Test-Endpoint "$BASE_URL/login" "登录页"

Write-Host ""
Write-Host "--- 功能模块检查 ---" -ForegroundColor Yellow
Test-Endpoint "$BASE_URL/product/list" "商品管理"
Test-Endpoint "$BASE_URL/order/list" "订单管理"
Test-Endpoint "$BASE_URL/marketing/coupon" "优惠券"
Test-Endpoint "$BASE_URL/marketing/promotion" "促销"

if ($FAIL_COUNT -eq 0) {
    Write-Host ""
    Write-Host "=== CMS Smoke 通过 ===" -ForegroundColor Green
    exit 0
} else {
    Write-Host ""
    Write-Host "=== CMS Smoke 失败: $FAIL_COUNT 项 ===" -ForegroundColor Red
    exit 1
}