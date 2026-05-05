# 广西规划馆文创商城 - 部署检查清单

## 部署前检查

### 1. 代码检查
- [ ] 所有代码已提交到版本控制系统
- [ ] 代码已通过代码审查
- [ ] 代码已通过静态检查
- [ ] 代码已通过单元测试
- [ ] 分支已合并到 main 分支

### 2. 数据库检查
- [ ] 数据库迁移脚本已准备就绪
- [ ] 数据库备份已完成
- [ ] 数据库权限已配置
- [ ] 数据库连接已测试
- [ ] 数据库性能已优化

### 3. 环境检查
- [ ] 生产环境已准备就绪
- [ ] 环境变量已配置（特别是密码和密钥）
- [ ] 依赖包已安装
- [ ] 配置文件已更新
- [ ] SSL 证书已配置

### 4. 安全检查
- [ ] 安全漏洞扫描已完成
- [ ] 权限控制已验证
- [ ] 输入验证已测试
- [ ] SQL注入防护已验证
- [ ] XSS 防护已验证

### 5. 备份检查
- [ ] 数据库备份已验证可恢复
- [ ] 配置文件已备份
- [ ] 上传文件已备份
- [ ] 备份脚本已测试

## 部署步骤

### 步骤1：准备部署环境
```bash
# 1. 连接到生产服务器
ssh user@your-server

# 2. 进入项目目录
cd /path/to/creative-mall

# 3. 拉取最新代码
git pull origin main

# 4. 检查环境变量
cat .env | grep -E "MYSQL_|JWT_|WECHAT_"
```

### 步骤2：数据库迁移
```bash
# 1. 备份当前数据库
./deploy/backup.sh

# 2. 执行数据库迁移
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

# 3. 验证迁移结果
docker-compose -f docker-compose.prod.yml exec backend npx prisma migrate status
```

### 步骤3：构建和部署
```bash
# 1. 构建镜像
docker-compose -f docker-compose.prod.yml build

# 2. 停止旧服务
docker-compose -f docker-compose.prod.yml down

# 3. 启动新服务
docker-compose -f docker-compose.prod.yml up -d

# 4. 检查服务状态
docker-compose -f docker-compose.prod.yml ps
```

### 步骤4：验证部署
```bash
# 1. 检查服务健康状态
docker inspect --format='{{.State.Health.Status}}' creative_mall_backend
docker inspect --format='{{.State.Health.Status}}' creative_mall_mysql
docker inspect --format='{{.State.Health.Status}}' creative_mall_redis

# 2. 检查日志
docker-compose -f docker-compose.prod.yml logs --tail=50 backend

# 3. 测试 API 接口
curl -f http://localhost:3000/health
```

## 部署后验证

### 1. 功能验证
- [ ] 用户注册/登录功能正常
- [ ] 商品浏览和搜索功能正常
- [ ] 购物车功能正常
- [ ] 订单创建和支付功能正常
- [ ] CMS 后台管理功能正常

### 2. 性能验证
- [ ] API 响应时间 < 500ms
- [ ] 页面加载时间 < 3s
- [ ] 数据库查询性能正常
- [ ] 并发处理能力正常

### 3. 安全验证
- [ ] HTTPS 正常工作
- [ ] 权限控制正常
- [ ] 输入验证正常
- [ ] 防刷机制正常

### 4. 监控验证
- [ ] 日志记录正常
- [ ] 健康检查正常
- [ ] 备份脚本正常
- [ ] 告警配置正常

## 回滚计划

### 回滚条件
- 核心功能无法使用
- 性能严重下降（响应时间 > 2s）
- 安全漏洞发现
- 数据丢失风险
- 用户投诉激增

### 回滚步骤
```bash
# 1. 停止当前服务
docker-compose -f docker-compose.prod.yml down

# 2. 恢复数据库备份
gunzip < /backup/mysql/creative_mall_YYYYMMDD_HHMMSS.sql.gz | docker exec -i creative_mall_mysql mysql -u root -p$MYSQL_ROOT_PASSWORD creative_mall

# 3. 回滚代码
git checkout <previous_version>

# 4. 重新构建
docker-compose -f docker-compose.prod.yml build

# 5. 启动服务
docker-compose -f docker-compose.prod.yml up -d

# 6. 验证回滚
curl -f http://localhost:3000/health
```

## 监控指标

### 业务指标
- 用户注册/登录数量
- 订单创建/完成数量
- 支付成功率
- 优惠券使用率
- 商品浏览量

### 性能指标
- API 响应时间（P95 < 500ms）
- 数据库连接数
- Redis 内存使用率
- CPU 和内存使用率
- 磁盘使用率

### 安全指标
- 登录失败次数
- 异常请求次数
- SQL 注入尝试次数
- XSS 攻击尝试次数

### 系统指标
- 容器运行状态
- 服务健康检查
- 日志错误数量
- 备份成功与否

## 应急联系人

### 技术负责人
- 姓名：________________
- 电话：________________
- 邮箱：________________

### 运维负责人
- 姓名：________________
- 电话：________________
- 邮箱：________________

### 产品负责人
- 姓名：________________
- 电话：________________
- 邮箱：________________

### 微信支付支持
- 姓名：________________
- 电话：________________
- 邮箱：________________

## 部署时间安排

### 部署窗口
- **开始时间**：________________
- **预计时长**：________________
- **结束时间**：________________
- **维护窗口**：凌晨 2:00-6:00（推荐）

### 通知计划
- **部署前通知**：提前24小时通知相关方
- **部署中通知**：每30分钟更新进度
- **部署后通知**：部署完成后立即通知
- **回滚通知**：如需回滚立即通知

## 部署后任务

### 监控任务
- [ ] 监控服务状态 24 小时
- [ ] 检查错误日志
- [ ] 验证备份脚本
- [ ] 更新监控告警

### 文档任务
- [ ] 更新部署文档
- [ ] 记录部署过程
- [ ] 更新版本号
- [ ] 通知相关人员

### 优化任务
- [ ] 分析性能数据
- [ ] 优化配置参数
- [ ] 清理临时文件
- [ ] 更新依赖包

---

**部署负责人**：________________  
**部署日期**：________________  
**部署状态**：□ 计划中 □ 进行中 □ 已完成 □ 已回滚  
**文档维护者**：运维团队  
**最后更新**：2026-04-23