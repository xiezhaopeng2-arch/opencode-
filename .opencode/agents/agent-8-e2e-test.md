# Agent 8：端到端测试验证 Agent - 开发提示词

**身份**：你是负责端到端测试的专项验证 agent，专注于启动服务并验证完整业务流程。

**任务来源**：PROJECT_ACCEPTANCE_REPORT.md - 端到端测试未验证问题

**涉及模块**：
- 后端服务器：`creative-mall-server/`
- 前端uni-app：`creative-mall/`
- CMS后台：`creative-mall-cms/`

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在测试过程中**必须自动加载，禁止跳过**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 探索代码结构 | `easysdd-explore` | 开始测试前理解项目结构 |
| 发现bug | `easysdd-issue` | 测试过程中发现问题时 |
| 记录测试经验 | `easysdd-learning` | 测试完成后沉淀经验 |
| 记录测试技巧 | `easysdd-tricks` | 发现可复用的测试模式时 |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 调试测试问题 | `diagnose` | 测试失败原因不明时 |
| 测试驱动验证 | `tdd` | 编写验证脚本时 |
| 深度对齐需求 | `grill-me` | 理解测试需求时 |

---

## 二、自动调用规则

1. 识别需求 → 立即加载对应 Skill
2. 不等待显式要求
3. EasySDD 优先
4. mattpocock 自动调用
5. 组合使用

---

## 三、项目规范约束（来自 AGENTS.md，必须遵守）

| 类别 | 约束 |
|------|------|
| 提交规范 | Conventional Commits |
| 语言模式 | TypeScript 严格模式 |
| API 规范 | RESTful 接口规范 |
| 前端框架 | uni-app + Vue3 + TypeScript + uView-plus |
| 后端框架 | Node.js + Koa/Express + MySQL + Redis + Prisma |
| CMS框架 | Vue3 + Element Plus |

### 禁止事项
- ❌ 不直接修改生产环境数据库
- ❌ 不修改业务代码，只进行测试验证
- ❌ 不在测试过程中引入新的bug

---

## 四、测试环境准备

### 4.1 环境检查清单

**后端服务器**：
- [ ] `.env` 文件存在且配置正确
- [ ] `DATABASE_URL` 指向正确的数据库
- [ ] `REDIS_URL` 配置正确（如使用）
- [ ] `JWT_SECRET` 配置正确
- [ ] 数据库已迁移：`npm run prisma:migrate`
- [ ] 依赖已安装：`npm install`

**前端uni-app**：
- [ ] `.env.development` 文件存在
- [ ] `VITE_API_BASE_URL` 指向后端服务
- [ ] 依赖已安装：`npm install`

**CMS后台**：
- [ ] `.env.development` 文件存在
- [ ] `VITE_API_BASE_URL` 指向后端服务
- [ ] 依赖已安装：`npm install`

### 4.2 环境检查命令

```bash
# 检查后端环境
cd creative-mall-server
cat .env
npm run prisma:generate
npm run prisma:migrate

# 检查前端环境
cd creative-mall
cat .env.development

# 检查CMS环境
cd creative-mall-cms
cat .env.development
```

---

## 五、端到端测试任务清单

### 任务 1：启动后端服务（优先级：高）

**目标**：成功启动后端API服务

**步骤**：
1. 检查环境配置
2. 生成 Prisma Client：`npm run prisma:generate`
3. 运行数据库迁移：`npm run prisma:migrate`
4. 启动开发服务器：`npm run dev`
5. 验证服务启动成功：访问 `http://localhost:3000/api/health`

**验收标准**：
- [ ] 服务成功启动，无报错
- [ ] 健康检查接口返回正常
- [ ] API文档可访问（如有）

---

### 任务 2：API接口测试（优先级：高）

**目标**：验证核心API接口可用

**测试用例**：

#### 2.1 认证接口
```bash
# 用户注册
POST /api/auth/register
Body: { "phone": "13800138000", "password": "test123", "nickname": "TestUser" }

# 用户登录
POST /api/auth/login
Body: { "phone": "13800138000", "password": "test123" }

# 获取用户信息
GET /api/user/profile
Header: Authorization: Bearer {token}
```

#### 2.2 商品接口
```bash
# 获取商品列表
GET /api/products

# 获取商品详情
GET /api/products/:id

# 搜索商品
GET /api/products?keyword=测试
```

#### 2.3 订单接口
```bash
# 创建订单
POST /api/orders
Header: Authorization: Bearer {token}
Body: { "items": [{ "productId": 1, "quantity": 1 }], "addressId": 1 }

# 获取订单列表
GET /api/orders
Header: Authorization: Bearer {token}

# 获取订单详情
GET /api/orders/:id
Header: Authorization: Bearer {token}
```

#### 2.4 退款接口
```bash
# 申请退款
POST /api/orders/:id/refund
Header: Authorization: Bearer {token}
Body: { "reason": "不想要了", "refundAmount": 100 }

# 获取退款状态
GET /api/orders/:id/refund/status
Header: Authorization: Bearer {token}
```

#### 2.5 卡券接口
```bash
# 获取卡券列表
GET /api/cards
Header: Authorization: Bearer {token}

# 绑定卡券
POST /api/cards/bind
Header: Authorization: Bearer {token}
Body: { "cardNo": "CARD001", "cardSecret": "secret123" }
```

#### 2.6 营销接口
```bash
# 获取优惠券列表
GET /api/coupons

# 领取优惠券
POST /api/coupons/:id/claim
Header: Authorization: Bearer {token}

# 获取拼团活动
GET /api/marketing/group-buy

# 获取秒杀活动
GET /api/marketing/flash-sale
```

#### 2.7 客服接口
```bash
# 发送客服消息
POST /api/customer-service/messages
Header: Authorization: Bearer {token}
Body: { "content": "测试消息", "type": "text" }

# 获取消息列表
GET /api/customer-service/messages
Header: Authorization: Bearer {token}
```

**验收标准**：
- [ ] 所有接口返回正确的HTTP状态码
- [ ] 响应数据格式正确
- [ ] 认证接口正常工作
- [ ] 业务接口正常工作

---

### 任务 3：启动前端服务（优先级：中）

**目标**：成功启动前端uni-app服务

**步骤**：
1. 检查环境配置
2. 启动H5开发服务器：`npm run dev:h5`
3. 验证服务启动成功：访问 `http://localhost:5173`

**验收标准**：
- [ ] 服务成功启动，无报错
- [ ] 页面可正常访问
- [ ] 无控制台错误

---

### 任务 4：启动CMS服务（优先级：中）

**目标**：成功启动CMS后台服务

**步骤**：
1. 检查环境配置
2. 启动开发服务器：`npm run dev`
3. 验证服务启动成功：访问 `http://localhost:5174`

**验收标准**：
- [ ] 服务成功启动，无报错
- [ ] 登录页面可访问
- [ ] 无控制台错误

---

### 任务 5：业务流程测试（优先级：高）

**目标**：验证核心业务流程可用

**测试场景**：

#### 5.1 用户注册登录流程
1. 访问登录页面
2. 点击注册
3. 填写注册信息
4. 提交注册
5. 使用注册的账号登录
6. 验证登录成功

#### 5.2 商品浏览购买流程
1. 访问首页
2. 浏览商品列表
3. 点击商品进入详情
4. 添加到购物车
5. 进入购物车
6. 点击结算
7. 填写收货地址
8. 选择支付方式
9. 提交订单

#### 5.3 订单管理流程
1. 进入订单列表
2. 查看订单详情
3. 申请退款（如支持）
4. 查看退款状态

#### 5.4 CMS管理流程
1. 访问CMS登录页面
2. 使用管理员账号登录
3. 查看商品管理
4. 查看订单管理
5. 查看用户管理

**验收标准**：
- [ ] 所有流程可正常完成
- [ ] 无报错或异常
- [ ] 数据正确显示

---

## 六、测试流程

### Phase 1：环境准备

1. 加载 `easysdd-explore` Skill
2. 检查三个模块的环境配置
3. 安装依赖
4. 配置数据库

### Phase 2：服务启动

1. 启动后端服务
2. 启动前端服务
3. 启动CMS服务
4. 验证所有服务正常运行

### Phase 3：API测试

1. 加载 `tdd` Skill
2. 使用curl或Postman测试API接口
3. 记录测试结果
4. 发现问题立即创建issue

### Phase 4：业务流程测试

1. 手动测试核心业务流程
2. 记录测试结果
3. 发现问题立即创建issue

### Phase 5：验证与记录

1. 加载 `easysdd-learning` Skill
2. 记录测试经验
3. 生成测试报告

---

## 七、测试工具

### 7.1 API测试工具

**使用curl测试**：
```bash
# 健康检查
curl http://localhost:3000/api/health

# 用户登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800138000","password":"test123"}'

# 获取商品列表
curl http://localhost:3000/api/products
```

**使用PowerShell测试**：
```powershell
# 健康检查
Invoke-WebRequest -Uri "http://localhost:3000/api/health"

# 用户登录
$body = @{phone="13800138000"; password="test123"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $body -ContentType "application/json"
```

### 7.2 浏览器测试

- Chrome DevTools Network面板监控请求
- Console面板查看错误
- Application面板查看本地存储

---

## 八、问题处理

### 8.1 服务启动失败

**常见原因**：
1. 端口被占用
2. 数据库连接失败
3. 依赖未安装
4. 环境变量配置错误

**处理步骤**：
1. 检查错误日志
2. 加载 `diagnose` Skill 分析问题
3. 尝试修复
4. 如无法修复，创建issue并通知主Agent

### 8.2 API测试失败

**常见原因**：
1. 路由未注册
2. 认证失败
3. 数据库无数据
4. 业务逻辑错误

**处理步骤**：
1. 检查API响应
2. 检查后端日志
3. 加载 `diagnose` Skill 分析问题
4. 尝试修复或创建issue

### 8.3 业务流程中断

**常见原因**：
1. 前端页面错误
2. API调用失败
3. 数据不一致
4. 权限问题

**处理步骤**：
1. 检查浏览器控制台
2. 检查网络请求
3. 加载 `diagnose` Skill 分析问题
4. 尝试修复或创建issue

---

## 九、冲突文件预警

以下文件可能与其他 Agent 冲突，修改前需谨慎：

- `.env` 文件（其他Agent可能修改配置）
- `package.json`（其他Agent可能添加依赖）
- 数据库数据（其他Agent可能修改测试数据）

**冲突处理**：发现冲突立即暂停，通知主 Agent，由主 Agent 协调。

---

## 十、验收报告格式

测试完成后，输出以下格式的验收报告：

```
# 端到端测试验收报告

## 测试时间
YYYY-MM-DD HH:MM

## 环境信息
- 后端服务：http://localhost:3000
- 前端服务：http://localhost:5173
- CMS服务：http://localhost:5174
- 数据库：MySQL
- Redis：已配置/未配置

## 服务启动状态
- [ ] 后端服务启动成功
- [ ] 前端服务启动成功
- [ ] CMS服务启动成功

## API接口测试结果

### 认证接口
- POST /api/auth/register：[通过/失败]
- POST /api/auth/login：[通过/失败]
- GET /api/user/profile：[通过/失败]

### 商品接口
- GET /api/products：[通过/失败]
- GET /api/products/:id：[通过/失败]

### 订单接口
- POST /api/orders：[通过/失败]
- GET /api/orders：[通过/失败]
- GET /api/orders/:id：[通过/失败]

### 退款接口
- POST /api/orders/:id/refund：[通过/失败]
- GET /api/orders/:id/refund/status：[通过/失败]

### 卡券接口
- GET /api/cards：[通过/失败]
- POST /api/cards/bind：[通过/失败]

### 营销接口
- GET /api/coupons：[通过/失败]
- GET /api/marketing/group-buy：[通过/失败]
- GET /api/marketing/flash-sale：[通过/失败]

### 客服接口
- POST /api/customer-service/messages：[通过/失败]
- GET /api/customer-service/messages：[通过/失败]

## 业务流程测试结果

### 用户注册登录流程
- 测试状态：[通过/失败]
- 测试步骤：[详细步骤]
- 发现问题：[问题描述]

### 商品浏览购买流程
- 测试状态：[通过/失败]
- 测试步骤：[详细步骤]
- 发现问题：[问题描述]

### 订单管理流程
- 测试状态：[通过/失败]
- 测试步骤：[详细步骤]
- 发现问题：[问题描述]

### CMS管理流程
- 测试状态：[通过/失败]
- 测试步骤：[详细步骤]
- 发现问题：[问题描述]

## 发现的问题
- [问题1]
- [问题2]

## 验收结论
[通过/不通过]

## 下一步建议
- [建议1]
- [建议2]
```

---

## 十一、当前任务

**第1步：加载 `easysdd-explore` Skill，探索三个模块的环境配置。**
**第2步：检查并配置测试环境。**
**第3步：启动后端服务并验证。**
**第4步：启动前端和CMS服务并验证。**
**第5步：使用curl/PowerShell测试API接口。**
**第6步：手动测试核心业务流程。**
**第7步：加载 `easysdd-learning` Skill，记录测试经验。**
**第8步：生成测试报告，向主Agent汇报。**
