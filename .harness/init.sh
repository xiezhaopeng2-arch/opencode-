#!/usr/bin/env bash
# ============================================================
# 广西规划馆文创商城 — Harness 环境自检脚本
# 用法: bash .harness/init.sh
# 在每次开发会话开始时运行，确保环境就绪
# ============================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PASS=0
FAIL=0
WARN=0
IS_WSL=false

# 检测 WSL
if grep -qi microsoft /proc/version 2>/dev/null; then
  IS_WSL=true
fi

echo "============================================"
echo " 文创商城 Harness 环境自检"
echo " 时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo " WSL: $IS_WSL"
echo "============================================"
echo ""

# -----------------------------------------------------------
check() {
  local label="$1"
  local result="$2"
  local hint="${3:-}"

  if [ "$result" -eq 0 ]; then
    echo -e " ${GREEN}[PASS]${NC} $label"
    PASS=$((PASS + 1))
  elif [ "$result" -eq 2 ]; then
    echo -e " ${YELLOW}[WARN]${NC} $label"
    [ -n "$hint" ] && echo -e "        ${YELLOW}→ $hint${NC}"
    WARN=$((WARN + 1))
  else
    echo -e " ${RED}[FAIL]${NC} $label"
    [ -n "$hint" ] && echo -e "        ${RED}→ $hint${NC}"
    FAIL=$((FAIL + 1))
  fi
}

# -----------------------------------------------------------
# 1. Node.js
# -----------------------------------------------------------
echo "--- 运行时 ---"

if command -v node &>/dev/null; then
  NODE_VER=$(node -v | sed 's/v//' | cut -d. -f1)
  if [ "$NODE_VER" -ge 18 ]; then
    check "Node.js >= 18  (当前: $(node -v))" 0
  else
    check "Node.js >= 18  (当前: $(node -v))" 1 "请升级 Node.js 到 18+ LTS"
  fi
else
  check "Node.js 已安装" 1 "请安装 Node.js 18+ LTS"
fi

if command -v npm &>/dev/null; then
  NPM_VER=$(npm -v | cut -d. -f1)
  if [ "$NPM_VER" -ge 9 ]; then
    check "npm >= 9     (当前: v$(npm -v))" 0
  else
    check "npm >= 9     (当前: v$(npm -v))" 2 "建议升级 npm"
  fi
else
  check "npm 已安装" 1 "npm 应随 Node.js 安装"
fi

# -----------------------------------------------------------
# 2. .env 文件
# -----------------------------------------------------------
echo ""
echo "--- 配置文件 ---"

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if [ -f "$PROJECT_ROOT/.env" ]; then
  check ".env 文件存在" 0
else
  check ".env 文件存在" 1 "请从 .env.example 复制并配置"
fi

if [ -f "$PROJECT_ROOT/.env.example" ]; then
  check ".env.example 模板存在" 0
else
  check ".env.example 模板存在" 2
fi

# -----------------------------------------------------------
# 3. 依赖安装
# -----------------------------------------------------------
echo ""
echo "--- 依赖安装 ---"

for module in creative-mall-server creative-mall creative-mall-cms; do
  if [ -d "$PROJECT_ROOT/$module/node_modules" ]; then
    check "$module/node_modules 存在" 0
  else
    check "$module/node_modules 存在" 1 "请 cd $module && npm install"
  fi
done

# -----------------------------------------------------------
# 4. 端口占用
# -----------------------------------------------------------
echo ""
echo "--- 端口占用 ---"

check_port() {
  local port="$1"
  local service="$2"
  if ss -tlnp 2>/dev/null | grep -q ":$port " || netstat -tlnp 2>/dev/null | grep -q ":$port "; then
    echo -e " ${YELLOW}[WARN]${NC} 端口 $port ($service) 已被占用"
    WARN=$((WARN + 1))
  else
    echo -e " ${GREEN}[PASS]${NC} 端口 $port ($service) 空闲"
    PASS=$((PASS + 1))
  fi
}

check_port 3000 "后端 API"
check_port 5173 "前端 H5"
check_port 5174 "CMS 后台"
check_port 3306 "MySQL"
check_port 6379 "Redis"

# -----------------------------------------------------------
# 5. Docker (可选)
# -----------------------------------------------------------
echo ""
echo "--- Docker (可选) ---"

if $IS_WSL; then
  DOCKER_CMD=""
  if command -v docker &>/dev/null; then
    DOCKER_CMD="docker"
  elif [ -f "/tmp/docker" ]; then
    DOCKER_CMD="/tmp/docker"
  elif [ -f "/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe" ]; then
    DOCKER_CMD="/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe"
  fi

  if [ -n "$DOCKER_CMD" ]; then
    if $DOCKER_CMD ps &>/dev/null 2>&1; then
      check "Docker Desktop 运行中 (WSL)" 0
    else
      check "Docker Desktop 运行中" 2 "请启动 Docker Desktop，然后: ln -sf '/mnt/c/Program Files/Docker/Docker/resources/bin/docker.exe' /tmp/docker"
    fi
  else
    check "Docker 可用" 2 "WSL 下建议安装 Docker Desktop"
  fi
else
  if command -v docker &>/dev/null; then
    if docker ps &>/dev/null 2>&1; then
      check "Docker 运行中" 0
    else
      check "Docker 运行中" 2 "请启动 Docker 服务"
    fi
  else
    check "Docker 已安装" 2 "本地开发建议安装 Docker (MySQL + Redis)"
  fi
fi

# -----------------------------------------------------------
# 6. 数据库连接 (可选)
# -----------------------------------------------------------
echo ""
echo "--- 数据库连接 (可选) ---"

if command -v mysql &>/dev/null; then
  DB_HOST=$(grep -oP 'DB_HOST=\K[^\s]+' "$PROJECT_ROOT/.env" 2>/dev/null || echo "127.0.0.1")
  DB_PORT=$(grep -oP 'DB_PORT=\K[^\s]+' "$PROJECT_ROOT/.env" 2>/dev/null || echo "3306")
  if mysql -h "$DB_HOST" -P "$DB_PORT" -e "SELECT 1" &>/dev/null 2>&1; then
    check "MySQL $DB_HOST:$DB_PORT 可连接" 0
  else
    check "MySQL 可连接" 2 "请启动 MySQL (docker compose up -d mysql)"
  fi
else
  check "MySQL 客户端可用" 2 "建议安装 mysql-client"
fi

# -----------------------------------------------------------
# 7. 文件完整性 (快速检查)
# -----------------------------------------------------------
echo ""
echo "--- 关键文件完整性 ---"

REQUIRED_FILES=(
  "creative-mall-server/src/app.ts"
  "creative-mall-server/prisma/schema.prisma"
  "creative-mall-server/package.json"
  "creative-mall/src/App.vue"
  "creative-mall/src/pages.json"
  "creative-mall/package.json"
  "creative-mall-cms/src/App.vue"
  "creative-mall-cms/src/router/index.ts"
  "creative-mall-cms/package.json"
  "docker-compose.yml"
  "AGENTS.md"
  ".harness/HARNESS.md"
)

for f in "${REQUIRED_FILES[@]}"; do
  if [ -f "$PROJECT_ROOT/$f" ]; then
    check "$f" 0
  else
    check "$f" 1 "关键文件缺失"
  fi
done

# -----------------------------------------------------------
# 汇总
# -----------------------------------------------------------
echo ""
echo "============================================"
TOTAL=$((PASS + WARN + FAIL))

echo -e " ${GREEN}PASS: $PASS${NC}"
echo -e " ${YELLOW}WARN: $WARN${NC}"
echo -e " ${RED}FAIL: $FAIL${NC}"
echo -e " 总计: $TOTAL"
echo "============================================"

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo -e "${RED}存在 $FAIL 项失败，请在继续前修复。${NC}"
  exit 1
elif [ "$WARN" -gt 0 ]; then
  echo ""
  echo -e "${YELLOW}存在 $WARN 项警告，建议修复但可继续。${NC}"
  exit 0
else
  echo ""
  echo -e "${GREEN}所有检查通过，环境就绪！${NC}"
  exit 0
fi
