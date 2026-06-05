#!/bin/bash
# Harness 初始化检查脚本
# 运行方式：bash .harness/init.sh

echo "=== Harness 初始化检查 ==="
echo ""

PASS=0
WARN=0
FAIL=0

check() {
  local desc="$1"
  local cmd="$2"
  if eval "$cmd" 2>/dev/null; then
    echo "  ✅ $desc"
    PASS=$((PASS + 1))
  else
    echo "  ⚠️  $desc (WARN: 不影响后续)"
    WARN=$((WARN + 1))
  fi
}

echo "--- 环境检查 ---"
check "state.json 存在" "test -f .harness/state.json"
check "regression_suite.yaml 存在" "test -f .harness/regression_suite.yaml"
check ".harness/results/ 目录可写" "test -d .harness/results && test -w .harness/results"

echo ""
echo "--- 项目文件检查 ---"
check "package.json 存在" "test -f package.json"
check "AI-DECISION.md 存在" "test -f AI-DECISION.md"

echo ""
echo "=== 结果 ==="
echo "  PASS: $PASS  WARN: $WARN  FAIL: $FAIL"
echo ""
echo "📋 下一步："
echo "  1. 编辑 .harness/regression_suite.yaml 按项目类型启用套件"
echo "  2. 运行 Harness L2 自评: harness self_evaluate --baseline"
echo "  3. 运行 Harness L3 回归: harness_regress --all"
echo "  4. 更新 state.json 的 harness.last_l2/last_l3"
