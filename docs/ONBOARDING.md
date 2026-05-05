# 广西规划馆文创商城 - 新人接手手册

## 一、项目概览

### 1.1 项目简介
广西规划馆文创商城是一个基于 uni-app + Vue3 的跨平台文创电商小程序，支持微信小程序和 Web H5 平台。项目旨在为广西规划馆打造一个完整的文创产品在线销售平台。

### 1.2 技术栈
- **前端**：uni-app + Vue3 + TypeScript + uView-plus
- **后端**：Node.js + Koa + Prisma + MySQL 8.0 + Redis 7
- **CMS**：Vue3 + TypeScript + Element Plus
- **部署**：Docker + Docker Compose + Nginx

### 1.3 项目结构
```
creative-mall/
├── creative-mall-server/     # 后端服务 (Koa + Prisma)
├── creative-mall/            # 前端小程序 (uni-app)
├── creative-mall-cms/        # CMS管理后台 (Vue3 + Element Plus)
├── deploy/                   # 部署配置 (Dockerfile, Nginx)
├── docs/                     # 项目文档
├── scripts/                  # 启动和构建脚本
├── docker-compose.yml        # 开发环境 Docker
├── docker-compose.prod.yml   # 生产环境 Docker
└── .env.example              # 环境变量模板
```

## 二、环境准备

### 2.1 必需软件
| 软件 | 版本要求 | 用途 |
|------|----------|------|
| Node.js | >= 18 | 运行时环境 |
| npm | >= 9 | 包管理器 |
| Docker Desktop | 最新版 | 容器化部署 |
| Git | 最新版 | 版本控制 |
| 微信开发者工具 | 最新版 | 小程序开发（可选） |

### 2.2 开发工具推荐
- **IDE**：VS Code + Vue Language Features + TypeScript
- **API 测试**：Postman 或 Apifox
- **数据库管理**：DBeaver 或 Navicat
- **接口文档**：Swagger/OpenAPI

### 2.3 账号权限
需要申请以下权限：
- [ ] 代码仓库访问权限
- [ ] 微信公众平台账号
- [ ] 微信支付商户号（生产环境）
- [ ] 云存储服务账号（生产环境）

## 三、开发环境搭建

### 3.1 快速启动（推荐）
```powershell
# 1. 克隆代码
git clone <仓库地址>
cd creative-mall

# 2. 复制环境变量
cp .env.example .env

# 3. 一键初始化
.\scripts\start.ps1

# 4. 启动开发服务（三个终端）
# 终端1：后端
cd creative-mall-server && npm run dev

# 终端2：前端H5
cd creative-mall && npm run dev:h5

# 终端3：CMS
cd creative-mall-cms && npm run dev
```

### 3.2 手动搭建
```powershell
# 1. 启动数据库
docker-compose up -d mysql redis

# 2. 安装依赖
cd creative-mall-server && npm install
cd ../creative-mall && npm install
cd ../creative-mall-cms && npm install

# 3. 数据库迁移
cd creative-mall-server
npx prisma migrate dev --name init
npx prisma db seed  # 导入种子数据

# 4. 生成 Prisma Client
npm run prisma:generate
```

### 3.3 验证环境
```powershell
# 检查服务状态
docker-compose ps

# 检查端口
netstat -ano | findstr :3000
netstat -ano | findstr :3306
netstat -ano | findstr :6379
```

## 四、开发规范

### 4.1 分支管理
```
main        # 生产分支，保护分支
├── develop # 开发分支
├── feature/user-auth  # 功能分支
├── hotfix/payment-bug # 热修复分支
└── release/v1.2.0     # 发布分支
```

### 4.2 Commit 规范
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

### 4.3 代码规范
- **TypeScript**：严格模式，禁止 `any` 类型
- **Vue 3**：使用 Composition API + `<script setup>`
- **命名规范**：
  - 组件：PascalCase
  - 变量/函数：camelCase
  - 常量：UPPER_SNAKE_CASE
  - 文件：kebab-case

### 4.4 API 规范
- **RESTful** 设计
- **统一响应格式**：
```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

## 五、项目结构详解

### 5.1 后端服务 (creative-mall-server)
```
creative-mall-server/
├── src/
│   ├── controllers/     # 控制器
│   ├── services/        # 业务逻辑
│   ├── models/          # 数据模型
│   ├── middleware/      # 中间件
│   ├── routes/          # 路由
│   ├── utils/           # 工具函数
│   └── app.ts          # 入口文件
├── prisma/
│   ├── schema.prisma   # 数据库模型
│   ├── migrations/     # 数据库迁移
│   └── seed.ts         # 种子数据
├── tests/              # 测试文件
└── package.json
```

### 5.2 前端小程序 (creative-mall)
```
creative-mall/
├── src/
│   ├── pages/          # 页面组件
│   ├── components/     # 公共组件
│   ├── api/            # API 接口
│   ├── store/          # 状态管理
│   ├── utils/          # 工具函数
│   ├── static/         # 静态资源
│   └── App.vue         # 根组件
├── uni.scss            # 全局样式
└── pages.json          # 页面配置
```

### 5.3 CMS管理后台 (creative-mall-cms)
```
creative-mall-cms/
├── src/
│   ├── views/          # 页面组件
│   ├── components/     # 公共组件
│   ├── api/            # API 接口
│   ├── store/          # 状态管理
│   ├── router/         # 路由配置
│   ├── utils/          # 工具函数
│   └── App.vue         # 根组件
├── public/             # 静态资源
└── vite.config.ts      # Vite 配置
```

## 六、常用命令

### 6.1 开发命令
```powershell
# 后端
cd creative-mall-server
npm run dev          # 开发模式
npm run build        # 构建
npm run prisma:generate  # 生成 Prisma Client
npm run prisma:migrate   # 数据库迁移

# 前端
cd creative-mall
npm run dev:h5       # H5 开发
npm run dev:mp-weixin    # 微信小程序开发
npm run build:h5     # 构建 H5
npm run build:mp-weixin  # 构建微信小程序

# CMS
cd creative-mall-cms
npm run dev          # 开发模式
npm run build        # 构建
```

### 6.2 Docker 命令
```powershell
# 开发环境
docker-compose up -d mysql redis    # 启动数据库
docker-compose down                 # 停止服务
docker-compose logs -f backend      # 查看日志

# 生产环境
docker-compose -f docker-compose.prod.yml up -d    # 启动所有服务
docker-compose -f docker-compose.prod.yml down     # 停止所有服务
docker-compose -f docker-compose.prod.yml logs -f  # 查看日志
```

### 6.3 数据库命令
```powershell
# 连接数据库
docker exec -it creative_mall_mysql mysql -u root -p

# 查看数据库
SHOW DATABASES;
USE creative_mall;
SHOW TABLES;

# 查看数据
SELECT * FROM users LIMIT 10;
```

## 七、调试技巧

### 7.1 后端调试
```typescript
// 使用 console.log
console.log('调试信息:', variable);

// 使用 debugger
debugger;  // 在 VS Code 中调试

// 查看请求日志
// 中间件中已配置请求日志
```

### 7.2 前端调试
```javascript
// H5 调试
// 使用浏览器开发者工具

// 微信小程序调试
// 使用微信开发者工具的调试器
```

### 7.3 API 调试
```bash
# 使用 curl
curl -X GET http://localhost:3000/api/products

# 使用 Postman
# 导入 API 文档中的集合
```

## 八、常见问题

### 8.1 环境问题
**Q: Docker 启动失败**
A: 检查 Docker Desktop 是否运行，端口是否被占用

**Q: 依赖安装失败**
A: 清理缓存 `npm cache clean --force`，删除 `node_modules` 重新安装

**Q: 数据库连接失败**
A: 检查 `.env` 中的 `DATABASE_URL` 配置，确保 MySQL 容器运行

### 8.2 开发问题
**Q: 前端页面空白**
A: 检查浏览器控制台错误，检查 API 地址配置

**Q: API 请求失败**
A: 检查后端服务是否运行，检查跨域配置

**Q: 小程序编译失败**
A: 检查 `pages.json` 配置，检查组件引用路径

### 8.3 部署问题
**Q: 生产环境部署失败**
A: 检查环境变量配置，检查 Docker 镜像构建日志

**Q: SSL 证书错误**
A: 检查证书文件路径，检查 Nginx SSL 配置

## 九、学习资源

### 9.1 技术文档
- [Vue 3 官方文档](https://vuejs.org/)
- [uni-app 官方文档](https://uniapp.dcloud.net.cn/)
- [Prisma 官方文档](https://www.prisma.io/docs/)
- [Koa 官方文档](https://koajs.com/)

### 9.2 项目文档
- [产品需求文档](./01_PRD_产品需求文档.md)
- [技术开发文档](./02_技术开发文档.md)
- [API 文档](../creative-mall-server/docs/API.md)
- [部署文档](./DEPLOY.md)
- [运维手册](./OPERATIONS.md)

### 9.3 团队资源
- **代码仓库**：[待填写]
- **项目管理**：[待填写]
- **设计稿**：[待填写]
- **接口文档**：[待填写]

## 十、入职 checklist

### 第一天
- [ ] 获取代码仓库权限
- [ ] 安装开发环境
- [ ] 成功运行项目
- [ ] 了解项目结构
- [ ] 阅读核心文档

### 第一周
- [ ] 完成开发环境搭建
- [ ] 了解技术栈
- [ ] 阅读代码规范
- [ ] 完成第一个小任务
- [ ] 参与代码审查

### 第一个月
- [ ] 独立完成功能开发
- [ ] 了解部署流程
- [ ] 参与技术讨论
- [ ] 提出改进建议
- [ ] 完成入职培训

## 十一、联系信息

### 技术团队
| 角色 | 姓名 | 联系方式 |
|------|------|----------|
| 技术负责人 | [待填写] | [待填写] |
| 前端负责人 | [待填写] | [待填写] |
| 后端负责人 | [待填写] | [待填写] |
| 运维负责人 | [待填写] | [待填写] |

### 问题反馈
- **技术问题**：在代码仓库提交 Issue
- **权限问题**：联系技术负责人
- **环境问题**：联系运维负责人

---

**文档维护者**：技术团队  
**最后更新**：2026-04-23  
**相关文档**：[技术开发文档](02_技术开发文档.md)、[部署文档](DEPLOY.md)