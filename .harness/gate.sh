#!/usr/bin/env bash
# ============================================================
# 广西规划馆文创商城 — Harness 全量门禁
# 用法: bash .harness/gate.sh
# AI 只需记住一条命令: bash .harness/gate.sh
# ============================================================
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FAILED=()

run_gate() {
  local label="$1"
  local dir="$2"
  local cmd="$3"

  echo -n "  [$label] "
  if (cd "$PROJECT_ROOT/$dir" && eval "$cmd" > /tmp/harness-gate.log 2>&1); then
    echo -e "${GREEN}PASS${NC}"
  else
    echo -e "${RED}FAIL${NC}"
    echo "  ── 错误输出（最后10行）──"
    tail -10 /tmp/harness-gate.log | sed 's/^/  │ /'
    echo "  ──────────────────────────"
    FAILED+=("$label")
  fi
}

echo "============================================"
echo " Harness 全量门禁"
echo " 时间: $(date '+%H:%M:%S')"
echo "============================================"
echo ""

# ---- 后端 ----
echo "--- creative-mall-server (后端) ---"
run_gate "lint     " "creative-mall-server" "npx eslint src --ext .ts --max-warnings 0"
run_gate "typecheck" "creative-mall-server" "npx tsc --noEmit"
run_gate "test     " "creative-mall-server" "npx jest --passWithNoTests 2>&1"
run_gate "build    " "creative-mall-server" "npm run build"

echo ""
# ---- CMS ----
echo "--- creative-mall-cms (管理后台) ---"
run_gate "lint     " "creative-mall-cms" "npx eslint . --ext .vue,.ts,.tsx --max-warnings 0"
run_gate "typecheck" "creative-mall-cms" "npx vue-tsc --noEmit"
run_gate "build    " "creative-mall-cms" "npm run build"

echo ""
# ---- 用户端 ----
echo "--- creative-mall (用户端) ---"
run_gate "build:h5 " "creative-mall" "npm run build:h5"

# ---- 汇总 ----
echo ""
echo "============================================"
if [ ${#FAILED[@]} -eq 0 ]; then
  echo -e " ${GREEN}全部通过 (ALL PASS)${NC}"
  echo "============================================"
  exit 0
else
  echo -e " ${RED}失败项: ${FAILED[*]}${NC}"
  echo ""
  echo " 修复步骤:"
  echo "   1. 查看上方错误输出"
  echo "   2. 修复后重新运行: bash .harness/gate.sh"
  echo "   3. 全部通过后再 commit"
  echo "============================================"
  exit 1
fi
