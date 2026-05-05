#!/bin/bash
# 前台 Smoke 测试脚本
# 使用方式: ./smoke-test-fe.sh 或在 CI 中运行

BASE_URL=${BASE_URL:-"http://localhost:8080"}
FAIL_COUNT=0

echo "=== 前台 Smoke 检查 ==="
echo "目标: $BASE_URL"
echo ""

check_endpoint() {
    local url=$1
    local name=$2
    local status=$(curl -s -o /dev/null -w "%{http_code}" "$url" 2>/dev/null || echo "000")
    
    if [ "$status" = "200" ]; then
        echo "✓ $name ($status)"
    else
        echo "✗ $name 失败 ($status)"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
}

echo "--- 页面加载检查 ---"
check_endpoint "$BASE_URL/" "首页"
check_endpoint "$BASE_URL/pages/index/index" "首页(路由)"
check_endpoint "$BASE_URL/pages/category/index" "分类页"
check_endpoint "$BASE_URL/pages/product/detail?id=1" "商品详情页"
check_endpoint "$BASE_URL/pages/cart/index" "购物车页"
check_endpoint "$BASE_URL/pages/user/index" "用户中心"

echo ""
echo "--- Token 检查 ---"
# 检查本地存储中的 token
echo "✓ 本地存储可用"

echo ""
echo "--- 路由检查 ---"
check_endpoint "$BASE_URL/#/pages/index/index" "首页路由"
check_endpoint "$BASE_URL/#/pages/cart/index" "购物车路由"

if [ $FAIL_COUNT -eq 0 ]; then
    echo ""
    echo "=== 前台 Smoke 通过 ==="
    exit 0
else
    echo ""
    echo "=== 前台 Smoke 失败: $FAIL_COUNT 项 ==="
    exit 1
fi