# 广西规划馆文创商城 - 快速参考卡片

## 一、常用命令速查

### 1.1 开发环境
```powershell
# 一键启动（推荐）
.\scripts\start.ps1

# 手动启动
docker-compose up -d mysql redis
cd creative-mall-server && npm run dev
cd creative-mall && npm run dev:h5
cd creative-mall-cms && npm run dev
```

### 1.2 生产环境
```bash
# 启动所有服务
docker-compose -f docker-compose.prod.yml up -d

# 查看状态
docker-compose -f docker-compose.prod.yml ps

# 查看日志
docker-compose -f docker-compose.prod.yml logs -f

# 停止服务
docker-compose -f docker-compose.prod.yml down
```

### 1.3 数据库操作
```bash
# 连接数据库
docker exec -it creative_mall_mysql mysql -u root -p

# 查看数据库
SHOW DATABASES;
USE creative_mall;
SHOW TABLES;

# 查看数据
SELECT * FROM users LIMIT 10;
```

### 1.4 备份恢复
```bash
# 执行备份
./deploy/backup.sh

# 恢复 MySQL
gunzip < /backup/mysql/creative_mall_20240101_120000.sql.gz | docker exec -i creative_mall_mysql mysql -u root -p creative_mall

# 恢复 Redis
docker cp /backup/redis/dump_20240101_120000.rdb creative_mall_redis:/data/dump.rdb
```

## 二、端口配置

### 2.1 开发环境端口
| 服务 | 端口 | 访问地址 |
|------|------|----------|
| 后端 API | 3000 | http://localhost:3000 |
| 前端 H5 | 5173 | http://localhost:5173 |
| CMS | 5174 | http://localhost:5174 |
| MySQL | 3306 | localhost:3306 |
| Redis | 6379 | localhost:6379 |

### 2.2 生产环境端口
| 服务 | 端口 | 访问地址 |
|------|------|----------|
| Nginx HTTP | 80 | http://yourdomain.com |
| Nginx HTTPS | 443 | https://yourdomain.com |
| 后端 API | 3000 | 内部访问 |
| 前端 H5 | 8080 | 内部访问 |
| MySQL | 3306 | 内部访问 |
| Redis | 6379 | 内部访问 |

## 三、环境变量配置

### 3.1 必须配置的环境变量
```bash
# 数据库配置
MYSQL_ROOT_PASSWORD=your_strong_password
MYSQL_USER=creative
MYSQL_PASSWORD=your_strong_password

# JWT 密钥
JWT_SECRET=your_very_long_secret_key_at_least_32_characters

# 微信支付（生产环境）
WECHAT_PAY_MCH_ID=your_merchant_id
WECHAT_PAY_API_KEY=your_api_key

# 微信小程序
WECHAT_APPID=your_appid
WECHAT_SECRET=your_secret
```

### 3.2 可选环境变量
```bash
# 日志配置
LOG_LEVEL=info  # error, warn, info, debug

# 备份配置
BACKUP_RETENTION_DAYS=7

# 监控配置
MONITORING_ENABLED=false
SENTRY_DSN=
```

## 四、故障排查速查

### 4.1 服务启动失败
```bash
# 检查 Docker 状态
docker ps

# 检查端口占用
netstat -ano | findstr :3000

# 查看错误日志
docker-compose -f docker-compose.prod.yml logs backend
```

### 4.2 数据库连接失败
```bash
# 检查 MySQL 容器
docker ps | grep mysql

# 检查数据库连接
docker exec -it creative_mall_mysql mysql -u root -p

# 检查环境变量
docker-compose -f docker-compose.prod.yml exec backend env | grep DATABASE_URL
```

### 4.3 API 响应缓慢
```bash
# 检查后端日志
docker-compose -f docker-compose.prod.yml logs backend | grep -i "slow"

# 检查数据库查询
docker exec -it creative_mall_mysql mysql -e "SHOW PROCESSLIST;"

# 检查系统资源
docker stats
```

## 五、监控检查

### 5.1 服务健康检查
```bash
# 检查所有服务状态
docker-compose -f docker-compose.prod.yml ps

# 检查特定服务健康状态
docker inspect --format='{{.State.Health.Status}}' creative_mall_backend
docker inspect --format='{{.State.Health.Status}}' creative_mall_mysql
docker inspect --format='{{.State.Health.Status}}' creative_mall_redis
```

### 5.2 资源使用监控
```bash
# 查看容器资源使用
docker stats

# 查看磁盘使用
df -h

# 查看内存使用
free -h
```

### 5.3 日志监控
```bash
# 查看实时日志
docker-compose -f docker-compose.prod.yml logs -f

# 查看错误日志
docker-compose -f docker-compose.prod.yml logs backend | grep -i error

# 查看访问日志
docker logs creative_mall_nginx
```

## 六、维护任务

### 6.1 日常维护
- [ ] 每天检查服务状态
- [ ] 每天检查错误日志
- [ ] 每天验证备份是否成功
- [ ] 每周清理 Docker 无用镜像

### 6.2 定期维护
- [ ] 每月更新系统安全补丁
- [ ] 每月检查数据库性能
- [ ] 每月测试备份恢复
- [ ] 每季度审查安全配置

### 6.3 清理命令
```bash
# 清理 Docker 无用资源
docker system prune -f

# 清理日志文件
docker-compose -f docker-compose.prod.yml logs --tail=0 --since=7d > /dev/null

# 清理旧备份
find /backup -name "*.gz" -mtime +7 -delete
```

## 七、安全配置

### 7.1 必须修改的默认配置
- [ ] MySQL root 密码
- [ ] MySQL 用户密码
- [ ] JWT 密钥
- [ ] 微信支付密钥
- [ ] 微信小程序密钥

### 7.2 安全检查清单
- [ ] 防火墙配置
- [ ] SSL 证书配置
- [ ] 访问日志启用
- [ ] 错误日志启用
- [ ] 定期安全更新

## 八、文档导航

### 8.1 核心文档
- [README.md](../README.md) - 项目概览
- [DEPLOY.md](DEPLOY.md) - 部署文档
- [OPERATIONS.md](OPERATIONS.md) - 运维手册
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - 故障排查
- [ONBOARDING.md](ONBOARDING.md) - 新人手册

### 8.2 技术文档
- [API 文档](../creative-mall-server/docs/API.md) - 接口文档
- [PORTS.md](../PORTS.md) - 端口配置
- [DEPLOYMENT_CHECKLIST.md](../DEPLOYMENT_CHECKLIST.md) - 部署检查清单

### 8.3 项目文档
- [产品需求文档](./01_PRD_产品需求文档.md)
- [技术开发文档](./02_技术开发文档.md)
- [交互设计文档](./03_交互设计文档.md)

---

**最后更新**：2026-04-23  
**维护者**：运维团队