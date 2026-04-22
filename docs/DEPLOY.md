# 广西规划馆文创商城 - 部署文档

## 环境要求

- Docker & Docker Compose
- Node.js >= 18 (本地开发)
- MySQL 8.0 (生产环境)
- Redis 7.0 (生产环境)

## 一、本地开发环境

### 1. 启动数据库（Docker）

```bash
docker-compose up -d mysql redis
```

### 2. 初始化数据库

```bash
cd creative-mall-server
cp .env.example .env
# 编辑 .env 配置数据库连接
npx prisma migrate dev --name init
npx prisma db seed  # 导入种子数据
```

### 3. 启动后端

```bash
cd creative-mall-server
npm install
npm run dev
```

### 4. 启动前端小程序（H5）

```bash
cd creative-mall
npm install
npm run dev:h5
```

### 5. 启动 CMS

```bash
cd creative-mall-cms
npm install
npm run dev
```

## 二、生产环境部署

### 1. 服务器准备

```bash
# 安装 Docker
curl -fsSL https://get.docker.com | sh

# 安装 Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
```

### 2. 上传代码

```bash
# 在服务器上克隆代码
git clone <repo-url>
cd creative-mall
```

### 3. 配置环境变量

```bash
cd creative-mall-server
cp .env.example .env
# 编辑 .env 填入真实配置
```

### 4. 构建和启动

```bash
# 启动所有服务
docker-compose -f docker-compose.prod.yml up -d

# 查看日志
docker-compose -f docker-compose.prod.yml logs -f
```

### 5. Nginx 配置

```bash
# 复制 Nginx 配置
sudo cp deploy/nginx.conf /etc/nginx/nginx.conf

# 申请 SSL 证书（使用 Let's Encrypt）
sudo certbot --nginx -d yourdomain.com
```

## 三、小程序发布

### 1. 构建微信小程序

```bash
cd creative-mall
npm run build:mp-weixin
```

### 2. 上传代码

1. 打开微信开发者工具
2. 导入 `creative-mall/dist/build/mp-weixin`
3. 填写 AppID
4. 上传代码

### 3. 审核发布

在微信公众平台提交审核：

1. 登录 mp.weixin.qq.com
2. 进入「版本管理」
3. 提交审核
4. 等待审核通过后发布

## 四、常见问题

### 1. 数据库连接失败

检查：
- `.env` 中 `DATABASE_URL` 是否正确
- MySQL 容器是否运行：`docker ps`
- 防火墙是否开放 3306 端口

### 2. 前端无法访问 API

检查：
- 后端服务是否运行
- Nginx 配置是否正确代理 `/api/` 请求
- 跨域配置是否正确

### 3. 小程序无法登录

检查：
- 微信公众平台是否配置了服务器域名
- 是否启用「不校验合法域名」
