# 广西规划馆文创商城 - 故障排查手册

## 一、故障排查流程

### 1.1 标准排查流程

```
1. 确认问题现象
   ↓
2. 收集错误信息
   ↓
3. 分析可能原因
   ↓
4. 制定解决方案
   ↓
5. 执行修复操作
   ↓
6. 验证修复结果
   ↓
7. 记录故障报告
```

### 1.2 紧急程度评估

| 紧急程度 | 定义 | 响应时间 | 处理要求 |
|----------|------|----------|----------|
| P0-紧急 | 核心功能完全不可用 | 15分钟 | 立即处理，全员参与 |
| P1-高 | 核心功能部分不可用 | 30分钟 | 立即处理 |
| P2-中 | 非核心功能异常 | 2小时 | 工作时间处理 |
| P3-低 | 轻微问题或优化 | 24小时 | 计划处理 |

## 二、服务启动问题

### 2.1 Docker 服务启动失败

#### 问题：MySQL 容器启动失败
```bash
# 症状
docker-compose -f docker-compose.prod.yml up -d mysql
# 错误：Error response from daemon: Conflict. The container name "/creative_mall_mysql" is already in use

# 排查步骤
docker ps -a | grep creative_mall_mysql
docker rm creative_mall_mysql
docker-compose -f docker-compose.prod.yml up -d mysql
```

#### 问题：Redis 容器启动失败
```bash
# 症状
docker-compose -f docker-compose.prod.yml up -d redis
# 错误：Error response from daemon: Conflict. The container name "/creative_mall_redis" is already in use

# 排查步骤
docker ps -a | grep creative_mall_redis
docker rm creative_mall_redis
docker-compose -f docker-compose.prod.yml up -d redis
```

#### 问题：端口冲突
```bash
# 症状
Error starting userland proxy: listen tcp4 0.0.0.0:3306: bind: address already in use

# 排查步骤
# Windows
netstat -ano | findstr :3306

# Linux/macOS
lsof -i :3306

# 解决方案
# 方案1: 停止占用端口的进程
# 方案2: 修改 docker-compose.yml 中的端口映射
```

### 2.2 后端服务启动失败

#### 问题：数据库连接失败
```bash
# 症状
Error: Can't reach database server at `localhost:3306`

# 排查步骤
# 1. 检查 MySQL 容器状态
docker ps | grep mysql

# 2. 检查数据库连接
docker exec -it creative_mall_mysql mysql -u root -p

# 3. 检查环境变量
docker-compose -f docker-compose.prod.yml exec backend env | grep DATABASE_URL

# 4. 检查网络连接
docker network ls
docker network inspect creative-mall_default
```

#### 问题：Prisma 连接错误
```bash
# 症状
Error: P1001: Can't reach database server

# 排查步骤
# 1. 检查 Prisma 配置
cd creative-mall-server
npx prisma db pull

# 2. 重新生成 Prisma Client
npx prisma generate

# 3. 检查数据库迁移
npx prisma migrate status
```

#### 问题：JWT 密钥错误
```bash
# 症状
JsonWebTokenError: invalid signature

# 排查步骤
# 1. 检查 JWT_SECRET 环境变量
docker-compose -f docker-compose.prod.yml exec backend env | grep JWT_SECRET

# 2. 确保密钥一致
echo $JWT_SECRET
```

### 2.3 前端服务启动失败

#### 问题：Vite 开发服务器启动失败
```bash
# 症状
Error: listen EADDRINUSE: address already in use :::5173

# 排查步骤
# 1. 检查端口占用
netstat -ano | findstr :5173

# 2. 修改端口
# 编辑 creative-mall/vite.config.ts
server: {
  port: 5174  # 修改端口
}
```

#### 问题：依赖安装失败
```bash
# 症状
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree

# 排查步骤
# 1. 清理缓存
npm cache clean --force

# 2. 删除 node_modules
rm -rf node_modules package-lock.json

# 3. 重新安装
npm install --legacy-peer-deps
```

## 三、数据库问题

### 3.1 连接问题

#### 问题：连接数过多
```bash
# 症状
Too many connections

# 排查步骤
# 1. 查看当前连接数
docker exec -it creative_mall_mysql mysql -e "SHOW STATUS LIKE 'Threads_connected';"

# 2. 查看连接详情
docker exec -it creative_mall_mysql mysql -e "SHOW PROCESSLIST;"

# 3. 增加最大连接数
docker exec -it creative_mall_mysql mysql -e "SET GLOBAL max_connections = 200;"
```

#### 问题：连接超时
```bash
# 症状
Connection timed out

# 排查步骤
# 1. 检查网络连接
ping mysql

# 2. 检查防火墙
iptables -L

# 3. 调整连接超时时间
# 编辑 MySQL 配置
wait_timeout = 28800
interactive_timeout = 28800
```

### 3.2 性能问题

#### 问题：查询缓慢
```bash
# 症状
API 响应时间超过 2 秒

# 排查步骤
# 1. 开启慢查询日志
docker exec -it creative_mall_mysql mysql -e "SET GLOBAL slow_query_log = 'ON';"
docker exec -it creative_mall_mysql mysql -e "SET GLOBAL long_query_time = 2;"

# 2. 查看慢查询
docker exec -it creative_mall_mysql mysql -e "SHOW VARIABLES LIKE 'slow_query_log_file';"

# 3. 分析查询计划
docker exec -it creative_mall_mysql mysql -e "EXPLAIN SELECT * FROM products WHERE category_id = 1;"
```

#### 问题：死锁
```bash
# 症状
Deadlock found when trying to get lock

# 排查步骤
# 1. 查看死锁信息
docker exec -it creative_mall_mysql mysql -e "SHOW ENGINE INNODB STATUS\G"

# 2. 查看当前锁等待
docker exec -it creative_mall_mysql mysql -e "SELECT * FROM information_schema.INNODB_LOCK_WAITS;"

# 3. 终止死锁事务
docker exec -it creative_mall_mysql mysql -e "KILL <thread_id>;"
```

### 3.3 数据问题

#### 问题：数据不一致
```bash
# 症状
数据查询结果与预期不符

# 排查步骤
# 1. 检查数据完整性
docker exec -it creative_mall_mysql mysql -e "CHECK TABLE products;"

# 2. 修复表
docker exec -it creative_mall_mysql mysql -e "REPAIR TABLE products;"

# 3. 优化表
docker exec -it creative_mall_mysql mysql -e "OPTIMIZE TABLE products;"
```

## 四、缓存问题

### 4.1 Redis 连接问题

#### 问题：Redis 连接失败
```bash
# 症状
Error: connect ECONNREFUSED 127.0.0.1:6379

# 排查步骤
# 1. 检查 Redis 容器状态
docker ps | grep redis

# 2. 检查 Redis 日志
docker logs creative_mall_redis

# 3. 测试连接
docker exec -it creative_mall_redis redis-cli ping
```

#### 问题：Redis 内存不足
```bash
# 症状
OOM command not allowed when used memory > 'maxmemory'

# 排查步骤
# 1. 查看内存使用
docker exec -it creative_mall_redis redis-cli info memory

# 2. 调整内存限制
# 编辑 docker-compose.prod.yml
redis:
  command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
```

### 4.2 缓存失效

#### 问题：缓存击穿
```bash
# 症状
大量请求同时访问过期缓存

# 解决方案
# 1. 使用互斥锁
# 2. 设置合理的过期时间
# 3. 使用布隆过滤器
```

#### 问题：缓存雪崩
```bash
# 症状
大量缓存同时失效

# 解决方案
# 1. 设置随机过期时间
# 2. 使用多级缓存
# 3. 限流降级
```

## 五、网络问题

### 5.1 API 调用失败

#### 问题：跨域错误
```bash
# 症状
Access to XMLHttpRequest at 'http://localhost:3000/api/products' from origin 'http://localhost:5173' has been blocked by CORS policy

# 排查步骤
# 1. 检查后端 CORS 配置
# 2. 检查 Nginx 代理配置
# 3. 检查前端请求头
```

#### 问题：代理配置错误
```bash
# 症状
502 Bad Gateway

# 排查步骤
# 1. 检查后端服务状态
docker ps | grep backend

# 2. 检查 Nginx 配置
docker exec -it creative_mall_nginx nginx -t

# 3. 检查网络连接
docker exec -it creative_mall_nginx ping backend
```

### 5.2 SSL 证书问题

#### 问题：证书过期
```bash
# 症状
NET::ERR_CERT_DATE_INVALID

# 排查步骤
# 1. 检查证书有效期
openssl x509 -in deploy/certs/server.crt -text -noout

# 2. 更新证书
# 使用 Let's Encrypt
certbot renew
```

#### 问题：证书不匹配
```bash
# 症状
SSL_ERROR_RX_RECORD_TOO_LONG

# 排查步骤
# 1. 检查证书配置
# 2. 检查 Nginx SSL 配置
# 3. 检查端口配置
```

## 六、应用逻辑问题

### 6.1 认证问题

#### 问题：Token 过期
```bash
# 症状
401 Unauthorized

# 排查步骤
# 1. 检查 JWT 配置
docker-compose -f docker-compose.prod.yml exec backend env | grep JWT

# 2. 检查 Token 有效期
# 3. 检查客户端 Token 存储
```

#### 问题：权限不足
```bash
# 症状
403 Forbidden

# 排查步骤
# 1. 检查用户角色
# 2. 检查权限配置
# 3. 检查 API 权限设置
```

### 6.2 支付问题

#### 问题：支付回调失败
```bash
# 症状
支付成功但订单状态未更新

# 排查步骤
# 1. 检查回调 URL 配置
# 2. 检查回调日志
# 3. 检查数据库事务
```

#### 问题：支付金额不匹配
```bash
# 症状
支付金额与订单金额不一致

# 排查步骤
# 1. 检查金额计算逻辑
# 2. 检查优惠券计算
# 3. 检查运费计算
```

## 七、性能问题

### 7.1 响应缓慢

#### 问题：API 响应时间过长
```bash
# 症状
API 响应时间超过 2 秒

# 排查步骤
# 1. 检查数据库查询
docker exec -it creative_mall_mysql mysql -e "SHOW PROCESSLIST;"

# 2. 检查 Redis 缓存
docker exec -it creative_mall_redis redis-cli info stats

# 3. 检查系统资源
docker stats
```

#### 问题：内存泄漏
```bash
# 症状
内存使用持续增长

# 排查步骤
# 1. 监控内存使用
docker stats

# 2. 检查应用内存
docker exec -it creative_mall_backend node -e "console.log(process.memoryUsage())"

# 3. 分析内存快照
# 使用 Node.js 内存分析工具
```

### 7.2 并发问题

#### 问题：并发请求处理失败
```bash
# 症状
高并发时部分请求失败

# 排查步骤
# 1. 检查连接池配置
# 2. 检查线程池配置
# 3. 检查限流配置
```

## 八、监控告警

### 8.1 告警规则

#### 服务健康检查
```yaml
# Prometheus 告警规则示例
groups:
  - name: service_health
    rules:
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "服务 {{ $labels.instance }} 宕机"
```

#### 资源使用告警
```yaml
# 资源使用告警规则
groups:
  - name: resource_usage
    rules:
      - alert: HighCPUUsage
        expr: 100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "CPU 使用率过高 {{ $value }}%"
```

### 8.2 告警处理

#### 告警级别
- **Critical**: 立即处理，影响核心业务
- **Warning**: 工作时间处理，可能影响性能
- **Info**: 记录观察，不影响业务

#### 告警响应
1. **确认告警**：确认告警真实有效
2. **评估影响**：评估对业务的影响程度
3. **制定方案**：制定解决方案
4. **执行修复**：执行修复操作
5. **验证结果**：验证修复效果
6. **记录总结**：记录故障处理过程

## 九、故障报告模板

### 9.1 故障报告格式

```markdown
# 故障报告

## 基本信息
- 故障时间：YYYY-MM-DD HH:MM:SS
- 故障时长：X小时X分钟
- 影响范围：[影响的服务和功能]
- 故障等级：[P0/P1/P2/P3]

## 故障现象
[详细描述故障现象]

## 排查过程
1. [排查步骤1]
2. [排查步骤2]
3. [排查步骤3]

## 根本原因
[分析故障的根本原因]

## 解决方案
[描述解决方案]

## 修复结果
[验证修复结果]

## 改进措施
[后续改进措施]

## 相关文档
- [相关日志]
- [相关监控]
- [相关配置]
```

### 9.2 故障复盘

#### 复盘会议议程
1. 故障回顾
2. 原因分析
3. 改进措施
4. 责任分配
5. 时间计划

#### 改进措施跟踪
- [ ] 措施1：[描述]
- [ ] 措施2：[描述]
- [ ] 措施3：[描述]

## 十、常用命令速查

### 10.1 Docker 命令
```bash
# 查看容器状态
docker ps -a

# 查看容器日志
docker logs <container_name>

# 进入容器
docker exec -it <container_name> /bin/sh

# 查看容器资源使用
docker stats

# 清理无用资源
docker system prune -f
```

### 10.2 数据库命令
```bash
# 连接 MySQL
docker exec -it creative_mall_mysql mysql -u root -p

# 查看数据库状态
SHOW STATUS;

# 查看当前连接
SHOW PROCESSLIST;

# 查看慢查询
SHOW VARIABLES LIKE 'slow_query%';
```

### 10.3 Redis 命令
```bash
# 连接 Redis
docker exec -it creative_mall_redis redis-cli

# 查看 Redis 状态
INFO

# 查看内存使用
INFO memory

# 清空缓存
FLUSHDB
```

### 10.4 Nginx 命令
```bash
# 测试配置
docker exec -it creative_mall_nginx nginx -t

# 重新加载配置
docker exec -it creative_mall_nginx nginx -s reload

# 查看访问日志
docker logs creative_mall_nginx

# 查看错误日志
docker exec -it creative_mall_nginx cat /var/log/nginx/error.log
```

---

**文档维护者**：运维团队  
**最后更新**：2026-04-23  
**相关文档**：[运维手册](OPERATIONS.md)、[部署文档](DEPLOY.md)