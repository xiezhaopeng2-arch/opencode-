#!/bin/bash

# 广西规划馆文创商城 - 一键启动脚本

echo "=========================================="
echo "广西规划馆文创商城 - 启动脚本"
echo "=========================================="

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装"
    exit 1
fi

echo "✅ npm 版本: $(npm -v)"

# 启动数据库 (如果 Docker 可用)
if command -v docker &> /dev/null; then
    echo ""
    echo "📦 启动 Docker 服务..."
    docker-compose up -d mysql redis
    echo "✅ MySQL 和 Redis 已启动"
else
    echo "⚠️  Docker 不可用，跳过数据库启动"
    echo "   请手动启动 MySQL (localhost:3306) 和 Redis (localhost:6379)"
fi

# 初始化后端
echo ""
echo "🔧 初始化后端..."
cd creative-mall-server
if [ ! -d "node_modules" ]; then
    npm install
fi
echo "✅ 后端依赖安装完成"

# 初始化前端
echo ""
echo "🔧 初始化前端..."
cd ../creative-mall
if [ ! -d "node_modules" ]; then
    npm install
fi
echo "✅ 前端依赖安装完成"

# 初始化 CMS
echo ""
echo "🔧 初始化 CMS..."
cd ../creative-mall-cms
if [ ! -d "node_modules" ]; then
    npm install
fi
echo "✅ CMS 依赖安装完成"

echo ""
echo "=========================================="
echo "✅ 初始化完成！"
echo ""
echo "启动服务："
echo "  后端: cd creative-mall-server && npm run dev"
echo "  前端: cd creative-mall && npm run dev:h5"
echo "  CMS:  cd creative-mall-cms && npm run dev"
echo "=========================================="
