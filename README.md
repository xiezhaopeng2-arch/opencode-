# 广西规划馆文创商城

## 项目简介

一款基于 uni-app + Vue3 的跨平台文创电商小程序，支持微信小程序和 Web H5 平台。本项目旨在为广西规划馆打造一个完整的文创产品在线销售平台，提供商品浏览、购物车、订单管理、用户中心等核心电商功能。

## 技术栈

### 前端（小程序/H5）
- **框架**: uni-app + Vue3 + TypeScript
- **状态管理**: Pinia
- **UI组件库**: uView-plus
- **构建工具**: Vite

### 后端
- **运行时**: Node.js >= 18
- **框架**: Koa / Express
- **数据库**: MySQL
- **缓存**: Redis
- **ORM**: Prisma / Sequelize

### CMS管理后台
- **框架**: Vue3 + TypeScript
- **UI组件库**: Element Plus
- **构建工具**: Vite

### 云服务
- **对象存储**: 腾讯云COS / 阿里云OSS
- **支付**: 微信支付

## 项目结构

```
creative-mall/              # 主仓库
├── docs/                   # 项目文档
│   ├── 01_PRD_产品需求文档.md
│   ├── 02_技术开发文档.md
│   └── 03_交互设计文档.md
├── creative-mall-server/   # 后端服务
├── creative-mall/          # 前端小程序
└── creative-mall-cms/      # CMS管理后台
```

## 核心功能

### 用户端（小程序/H5）
- ✅ 首页浏览（轮播图、分类Tab、商品瀑布流）
- ✅ 商品分类（左右分栏、11个分类）
- ✅ 商品详情（SKU多规格选择、评价、推荐）
- ✅ 购物车（空/正常/编辑3态）
- ✅ 订单流程（创建→支付→发货→收货→完成/售后）
- ✅ 用户中心（订单、积分、优惠券、地址）
- ✅ 微信登录授权

### CMS后台管理
- ✅ 仪表盘（数据概览）
- ✅ 商品管理（CRUD、上下架、SKU管理）
- ✅ 订单管理（列表、发货、退款处理）
- ✅ 用户管理（列表、详情）
- ✅ 营销工具（优惠券、积分规则）
- ✅ 系统设置（基础配置、运费、支付）

## 快速开始

### 环境要求
- Node.js >= 18
- MySQL >= 8.0
- Redis >= 6.0
- 微信开发者工具（小程序开发）

### 安装依赖

```bash
# 后端
cd creative-mall-server
npm install

# 前端
cd creative-mall
npm install

# CMS
cd creative-mall-cms
npm install
```

### 本地开发

```bash
# 启动后端服务
cd creative-mall-server
npm run dev

# 启动前端（H5）
cd creative-mall
npm run dev:h5

# 启动前端（微信小程序）
cd creative-mall
npm run dev:mp-weixin

# 启动CMS
cd creative-mall-cms
npm run dev
```

## 开发规范

### 分支管理
- `main`: 生产分支，保护分支
- `develop`: 开发分支
- `feature/*`: 功能分支
- `hotfix/*`: 热修复分支

### Commit 规范
采用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建/工具相关
```

## 文档

- [产品需求文档](./docs/01_PRD_产品需求文档.md)
- [技术开发文档](./docs/02_技术开发文档.md)
- [交互设计文档](./docs/03_交互设计文档.md)
- [API 文档](./creative-mall-server/docs/API.md)
- [部署文档](./docs/DEPLOY.md)
- [贡献指南](./CONTRIBUTING.md)

## 项目状态

| 模块 | 状态 | 说明 |
|------|------|------|
| 后端 API | ✅ 完成 | 30个接口，15张表 |
| 前端小程序 | ✅ 完成 | 8个页面 |
| CMS 后台 | ✅ 完成 | 12个页面 |
| 部署配置 | ✅ 完成 | Docker/Nginx |
| 文档 | ✅ 完成 | PRD/技术/交互/部署 |

## 启动脚本

```bash
# 启动数据库
docker-compose up -d mysql redis

# 启动后端
cd creative-mall-server && npm install && npm run dev

# 启动前端
cd creative-mall && npm install && npm run dev:h5

# 启动 CMS
cd creative-mall-cms && npm install && npm run dev
```

## 开发团队

- 项目负责人: [待定]
- 前端开发: [待定]
- 后端开发: [待定]
- UI设计: [待定]

## 许可证

[待定]

## 联系方式

- 项目地址: [待定]
- 问题反馈: [待定]
