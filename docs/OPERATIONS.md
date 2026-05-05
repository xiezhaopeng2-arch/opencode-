# 广西规划馆文创商城 - 运维手册

## 一、日志管理

### 1.1 日志位置

所有服务的日志都通过 Docker 的 json-file 驱动收集，配置如下：

| 服务 | 日志路径 | 最大文件大小 | 保留文件数 |
|------|----------|-------------|-----------|
| MySQL | Docker 容器日志 | 10MB | 3 |
| Redis | Docker 容器日志 | 10MB | 3 |
| 后端服务 | Docker 容器日志 | 20MB | 5 |
| 前端服务 | Docker 容器日志 | 10MB | 3 |
| Nginx | Docker 容器日志 | 10MB | 3 |

### 1.2 查看日志

```bash
# 查看所有服务日志
docker-compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker-compose -f docker-compose.prod.yml logs -f backend
docker-compose -f docker-compose.prod.yml logs -f mysql
docker-compose -f docker-compose.prod.yml logs -f nginx

# 查看最近100行日志
docker-compose -f docker-compose.prod.yml logs --tail=100 backend

# 查看特定时间范围的日志
docker-compose -f docker-compose.prod.yml logs --since="2024-01-01T00:00:00" backend
```

### 1.3 日志级别配置

后端服务支持以下日志级别（通过环境变量 `LOG_LEVEL` 配置）：

- `error`: 只记录错误
- `warn`: 记录错误和警告
- `info`: 记录一般信息（默认）
- `debug`: 记录调试信息

```bash
# 修改日志级别
echo "LOG_LEVEL=debug" >> .env
docker-compose -f docker-compose.prod.yml restart backend
```

### 1.4 日志分析建议

1. **定期检查错误日志**：每天检查一次错误日志，重点关注：
   - 数据库连接错误
   - 支付接口异常
   - 认证失败

2. **性能监控**：关注以下指标：
   - API 响应时间
   - 数据库查询时间
   - 内存使用情况

3. **安全审计**：记录以下事件：
   - 登录失败
   - 权限验证失败
   - 异常请求

## 二、监控配置

### 2.1 健康检查

所有服务都配置了健康检查：

```bash
# 查看服务健康状态
docker-compose -f docker-compose.prod.yml ps

# 手动检查健康状态
docker exec creative_mall_backend wget --no-verbose --tries=1 --spider http://localhost:3000/health
docker exec creative_mall_mysql mysqladmin ping -h localhost
docker exec creative_mall_redis redis-cli ping
```

### 2.2 监控指标

#### 业务指标
- 用户注册/登录数量
- 订单创建/完成数量
- 支付成功率
- 优惠券使用率

#### 性能指标
- API 响应时间（P95 < 500ms）
- 数据库连接数
- Redis 内存使用率
- CPU 和内存使用率

#### 安全指标
- 登录失败次数
- 异常请求次数
- SQL 注入尝试次数

### 2.3 监控工具建议

#### 基础监控（推荐）
1. **Docker Stats**：实时查看容器资源使用
   ```bash
   docker stats
   ```

2. **cAdvisor**：容器资源监控
   ```bash
   docker run -d --name=cadvisor -p 8080:8080 -v /:/rootfs:ro -v /var/run:/var/run:ro -v /sys:/sys:ro -v /var/lib/docker/:/var/lib/docker:ro google/cadvisor
   ```

#### 高级监控（可选）
1. **Prometheus + Grafana**：完整的监控解决方案
2. **ELK Stack**：日志收集和分析
3. **Sentry**：错误追踪

### 2.4 告警配置

建议配置以下告警：

1. **服务不可用**：任何服务健康检查失败
2. **资源使用过高**：CPU > 80%，内存 > 85%
3. **数据库连接失败**：连续3次连接失败
4. **支付失败率过高**：支付失败率 > 5%

## 三、备份策略

### 3.1 备份内容

| 备份对象 | 备份频率 | 保留时间 | 备份方式 |
|----------|----------|----------|----------|
| MySQL 数据库 | 每天 | 7天 | mysqldump |
| Redis 数据 | 每天 | 3天 | RDB 文件 |
| 上传文件 | 每天 | 30天 | rsync |
| 配置文件 | 每次变更 | 永久 | git |

### 3.2 自动备份脚本

创建备份脚本 `deploy/backup.sh`：

```bash
#!/bin/bash
# 广西规划馆文创商城 - 自动备份脚本

set -e

# 配置
BACKUP_DIR="/backup"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-7}

# 创建备份目录
mkdir -p $BACKUP_DIR/mysql
mkdir -p $BACKUP_DIR/redis

echo "开始备份 - $DATE"

# 1. 备份 MySQL
echo "备份 MySQL 数据库..."
docker exec creative_mall_mysql mysqldump -u root -p$MYSQL_ROOT_PASSWORD creative_mall > $BACKUP_DIR/mysql/creative_mall_$DATE.sql
gzip $BACKUP_DIR/mysql/creative_mall_$DATE.sql

# 2. 备份 Redis
echo "备份 Redis 数据..."
docker exec creative_mall_redis redis-cli BGSAVE
sleep 5
docker cp creative_mall_redis:/data/dump.rdb $BACKUP_DIR/redis/dump_$DATE.rdb

# 3. 清理旧备份
echo "清理旧备份..."
find $BACKUP_DIR/mysql -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete
find $BACKUP_DIR/redis -name "*.rdb" -mtime +$RETENTION_DAYS -delete

echo "备份完成 - $DATE"
```

### 3.3 备份恢复

#### MySQL 恢复
```bash
# 1. 停止后端服务
docker-compose -f docker-compose.prod.yml stop backend

# 2. 恢复数据库
gunzip < /backup/mysql/creative_mall_20240101_120000.sql.gz | docker exec -i creative_mall_mysql mysql -u root -p$MYSQL_ROOT_PASSWORD creative_mall

# 3. 启动后端服务
docker-compose -f docker-compose.prod.yml start backend
```

#### Redis 恢复
```bash
# 1. 停止 Redis
docker-compose -f docker-compose.prod.yml stop redis

# 2. 恢复数据
docker cp /backup/redis/dump_20240101_120000.rdb creative_mall_redis:/data/dump.rdb

# 3. 启动 Redis
docker-compose -f docker-compose.prod.yml start redis
```

### 3.4 备份验证

建议每月执行一次备份恢复测试：

```bash
# 1. 在测试环境恢复备份
# 2. 验证数据完整性
# 3. 验证应用功能
# 4. 记录测试结果
```

## 四、故障排查

### 4.1 常见问题

#### 4.1.1 服务启动失败

**症状**：`docker-compose up -d` 后服务状态为 "Restarting"

**排查步骤**：
```bash
# 1. 查看服务日志
docker-compose -f docker-compose.prod.yml logs <service_name>

# 2. 检查服务状态
docker-compose -f docker-compose.prod.yml ps

# 3. 检查资源使用
docker stats

# 4. 检查端口占用
netstat -tulpn | grep <port>
```

#### 4.1.2 数据库连接失败

**症状**：后端服务无法连接数据库

**排查步骤**：
```bash
# 1. 检查 MySQL 容器状态
docker ps | grep mysql

# 2. 检查 MySQL 日志
docker logs creative_mall_mysql

# 3. 测试数据库连接
docker exec -it creative_mall_mysql mysql -u root -p

# 4. 检查环境变量
docker-compose -f docker-compose.prod.yml exec backend env | grep DATABASE_URL
```

#### 4.1.3 API 响应缓慢

**症状**：API 响应时间超过 2 秒

**排查步骤**：
```bash
# 1. 检查后端日志
docker-compose -f docker-compose.prod.yml logs backend | grep -i "slow"

# 2. 检查数据库查询
docker exec -it creative_mall_mysql mysql -e "SHOW PROCESSLIST;"

# 3. 检查 Redis 连接
docker exec -it creative_mall_redis redis-cli info stats

# 4. 检查系统资源
docker stats
```

#### 4.1.4 支付功能异常

**症状**：支付接口返回错误

**排查步骤**：
1. 检查微信支付配置是否正确
2. 检查网络连接是否正常
3. 检查证书是否过期
4. 查看后端支付相关日志

### 4.2 应急处理

#### 4.2.1 服务降级

当某个服务出现问题时，可以临时降级：

```bash
# 停止问题服务
docker-compose -f docker-compose.prod.yml stop <service_name>

# 重启其他服务
docker-compose -f docker-compose.prod.yml restart
```

#### 4.2.2 回滚操作

```bash
# 1. 停止所有服务
docker-compose -f docker-compose.prod.yml down

# 2. 恢复数据库备份
# 参考 3.3 节

# 3. 回滚代码
git checkout <previous_version>

# 4. 重新构建
docker-compose -f docker-compose.prod.yml build

# 5. 启动服务
docker-compose -f docker-compose.prod.yml up -d
```

#### 4.2.3 紧急联系人

| 角色 | 姓名 | 电话 | 邮箱 |
|------|------|------|------|
| 技术负责人 | [待填写] | [待填写] | [待填写] |
| 运维负责人 | [待填写] | [待填写] | [待填写] |
| 产品负责人 | [待填写] | [待填写] | [待填写] |

## 五、维护任务

### 5.1 日常维护

- [ ] 每天检查服务状态
- [ ] 每天检查错误日志
- [ ] 每天验证备份是否成功
- [ ] 每周清理 Docker 无用镜像和容器

### 5.2 定期维护

- [ ] 每月更新系统安全补丁
- [ ] 每月检查数据库性能
- [ ] 每月测试备份恢复
- [ ] 每季度审查安全配置

### 5.3 维护命令

```bash
# 清理 Docker 无用资源
docker system prune -f

# 查看 Docker 磁盘使用
docker system df

# 更新服务镜像
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d

# 重启所有服务
docker-compose -f docker-compose.prod.yml restart
```

## 六、性能优化

### 6.1 数据库优化

1. **索引优化**：定期检查慢查询，添加必要索引
2. **连接池配置**：调整 Prisma 连接池大小
3. **查询优化**：避免 N+1 查询问题

### 6.2 Redis 优化

1. **内存管理**：设置合适的 maxmemory 和淘汰策略
2. **持久化**：根据业务需求调整 RDB 和 AOF 配置
3. **连接池**：配置合适的连接池大小

### 6.3 Nginx 优化

1. **缓存配置**：静态资源缓存
2. **压缩**：启用 gzip 压缩
3. **负载均衡**：配置 upstream 负载均衡

## 七、安全建议

### 7.1 系统安全

1. **定期更新**：保持系统和依赖包最新
2. **防火墙**：只开放必要端口
3. **SSL 证书**：使用有效的 SSL 证书

### 7.2 应用安全

1. **输入验证**：所有用户输入都要验证
2. **SQL 注入防护**：使用参数化查询
3. **XSS 防护**：对输出进行编码
4. **CSRF 防护**：使用 CSRF Token

### 7.3 数据安全

1. **加密存储**：敏感数据加密存储
2. **访问控制**：最小权限原则
3. **审计日志**：记录所有敏感操作

---

**文档维护者**：运维团队  
**最后更新**：2026-04-23  
**相关文档**：[部署文档](DEPLOY.md)、[端口配置](PORTS.md)