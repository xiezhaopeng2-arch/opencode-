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

#### 1.1 系统要求
- **操作系统**：Ubuntu 20.04/22.04 LTS 或 CentOS 7/8
- **内存**：最低 4GB，推荐 8GB+
- **存储**：最低 50GB SSD
- **网络**：公网 IP，开放 80、443 端口

#### 1.2 安装 Docker
```bash
# 安装 Docker
curl -fsSL https://get.docker.com | sh

# 启动 Docker 服务
sudo systemctl start docker
sudo systemctl enable docker

# 将当前用户加入 docker 组（避免每次使用 sudo）
sudo usermod -aG docker $USER
```

#### 1.3 安装 Docker Compose
```bash
# 安装 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 验证安装
docker-compose --version
```

#### 1.4 配置防火墙
```bash
# Ubuntu (使用 ufw)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw enable

# CentOS (使用 firewalld)
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --permanent --add-port=22/tcp
sudo firewall-cmd --reload
```

### 2. 代码部署

#### 2.1 克隆代码
```bash
# 克隆代码
git clone <repo-url>
cd creative-mall

# 切换到生产分支
git checkout main
```

#### 2.2 配置环境变量
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量（重要！）
vim .env
```

**必须修改的配置项**：
```bash
# 数据库密码
MYSQL_ROOT_PASSWORD=your_strong_password
MYSQL_USER=creative
MYSQL_PASSWORD=your_strong_password

# JWT 密钥
JWT_SECRET=your_very_long_secret_key_at_least_32_characters

# 微信支付配置（生产环境）
WECHAT_PAY_MCH_ID=your_merchant_id
WECHAT_PAY_API_KEY=your_api_key

# 微信小程序配置
WECHAT_APPID=your_appid
WECHAT_SECRET=your_secret
```

### 3. 构建和启动

#### 3.1 构建镜像
```bash
# 构建所有服务
docker-compose -f docker-compose.prod.yml build

# 或者分别构建
docker-compose -f docker-compose.prod.yml build backend
docker-compose -f docker-compose.prod.yml build web
```

#### 3.2 启动服务
```bash
# 启动所有服务
docker-compose -f docker-compose.prod.yml up -d

# 查看服务状态
docker-compose -f docker-compose.prod.yml ps

# 查看日志
docker-compose -f docker-compose.prod.yml logs -f
```

#### 3.3 数据库初始化
```bash
# 首次部署需要执行数据库迁移
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# 可选：导入种子数据
docker-compose -f docker-compose.prod.yml exec backend npx prisma db seed
```

### 4. SSL 证书配置

#### 4.1 使用 Let's Encrypt（推荐）
```bash
# 安装 certbot
sudo apt install certbot

# 申请证书
sudo certbot certonly --standalone -d yourdomain.com

# 复制证书到项目目录
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem deploy/certs/server.crt
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem deploy/certs/server.key

# 设置自动续期
sudo crontab -e
# 添加：0 12 * * * /usr/bin/certbot renew --quiet && docker-compose -f /path/to/docker-compose.prod.yml restart nginx
```

#### 4.2 使用自签名证书（测试环境）
```bash
# 生成自签名证书
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout deploy/certs/server.key \
  -out deploy/certs/server.crt \
  -subj "/C=CN/ST=Guangxi/L=Nanning/O=Guangxi Planning Museum/CN=localhost"
```

### 5. Nginx 配置

#### 5.1 自定义域名配置
编辑 `deploy/nginx.conf`，修改 `server_name`：
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    # ... 其他配置
}
```

#### 5.2 负载均衡配置（可选）
```nginx
upstream backend {
    server backend:3000;
    # 添加更多后端实例
    # server backend2:3000;
}
```

### 6. 监控和日志

#### 6.1 查看服务状态
```bash
# 查看容器状态
docker-compose -f docker-compose.prod.yml ps

# 查看资源使用
docker stats

# 查看健康状态
docker inspect --format='{{.State.Health.Status}}' creative_mall_backend
```

#### 6.2 日志管理
```bash
# 查看实时日志
docker-compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker-compose -f docker-compose.prod.yml logs -f backend

# 查看最近100行日志
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

### 7. 备份策略

#### 7.1 自动备份
```bash
# 给备份脚本添加执行权限
chmod +x deploy/backup.sh

# 手动执行备份
./deploy/backup.sh

# 设置定时备份（每天凌晨2点执行）
crontab -e
# 添加：0 2 * * * cd /path/to/creative-mall && ./deploy/backup.sh
```

#### 7.2 备份恢复
```bash
# 恢复 MySQL 备份
gunzip < /backup/mysql/creative_mall_20240101_120000.sql.gz | docker exec -i creative_mall_mysql mysql -u root -p$MYSQL_ROOT_PASSWORD creative_mall

# 恢复 Redis 备份
docker cp /backup/redis/dump_20240101_120000.rdb creative_mall_redis:/data/dump.rdb
docker-compose -f docker-compose.prod.yml restart redis
```

### 8. 维护操作

#### 8.1 服务重启
```bash
# 重启所有服务
docker-compose -f docker-compose.prod.yml restart

# 重启特定服务
docker-compose -f docker-compose.prod.yml restart backend
```

#### 8.2 服务更新
```bash
# 拉取最新代码
git pull origin main

# 重新构建镜像
docker-compose -f docker-compose.prod.yml build

# 滚动更新
docker-compose -f docker-compose.prod.yml up -d --no-deps backend
```

#### 8.3 数据库迁移
```bash
# 执行数据库迁移
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# 查看迁移状态
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate status
```

### 9. 故障处理

#### 9.1 服务无法启动
```bash
# 查看错误日志
docker-compose -f docker-compose.prod.yml logs backend

# 检查端口占用
netstat -tulpn | grep :3000

# 检查容器状态
docker-compose -f docker-compose.prod.yml ps
```

#### 9.2 数据库连接失败
```bash
# 检查 MySQL 容器
docker ps | grep mysql

# 检查数据库连接
docker exec -it creative_mall_mysql mysql -u root -p

# 检查网络连接
docker network ls
docker network inspect creative-mall_default
```

#### 9.3 回滚操作
```bash
# 停止服务
docker-compose -f docker-compose.prod.yml down

# 回滚代码
git checkout <previous_version>

# 恢复数据库备份
# 参考 7.2 备份恢复

# 重新构建和启动
docker-compose -f docker-compose.prod.yml up -d --build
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
