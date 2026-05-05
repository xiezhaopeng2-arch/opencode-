# 广西规划馆文创商城 - Vibe Coding 开发提示词库

> 本文档基于 Vibe Coding 重做手册，为广西规划馆文创商城项目每个阶段定制了详细提示词。
> 使用方式：复制对应阶段的提示词给 AI agent执行，执行后按验收标准核对。

---

## 目录

- [Stage 0：项目宪法](#stage-0-项目宪法)
- [Stage 1：工程基线](#stage-1-工程基线)
- [Stage 2：数据模型与接口契约](#stage-2-数据模型与接口契约)
- [Stage 3：设计系统与页面骨架](#stage-3-设计系统与页面骨架)
- [Stage 4：用户与登录纵切](#stage-4-用户与登录纵切)
- [Stage 5：商品与分类纵切](#stage-5-商品与分类纵切)
- [Stage 6：购物车纵切](#stage-6-购物车纵切)
- [Stage 7：订单、支付、售后纵切](#stage-7-订单支付售后纵切)
- [Stage 8：营销与资产纵切](#stage-8-营销与资产纵切)
- [Stage 9：测试、回归与发布](#stage-9-测试回归与发布)
- [Stage 10：部署、监控与交接](#stage-10-部署监控与交接)

---

## Stage 0：项目宪法

**目标**：冻结项目边界、技术栈和非目标，防止后续开发中AI一边写一边扩大范围。

### 阶段目标
1. 定义 V1 范围、非目标和核心业务闭环
2. 冻结技术栈与主路径
3. 把门禁清单写清楚
4. 标出当前仓库中不应继续沿用的历史歧义路径

### 提示词

```
你是本项目的首席架构代理。请只做分析与文档输出，不写业务代码。

## 项目背景
- 项目名称：广西规划馆文创商城
- 项目类型：跨平台文创电商小程序（Web H5 + 微信小程序）
- 目标用户：游客、消费者、CMS管理员

## 技术栈（已冻结，不可更改）
- 前端小程序：uni-app + Vue3 + TypeScript + Pinia + uView-plus
- 后端：Node.js + Koa + Prisma + MySQL + Redis
- CMS后台：Vue3 + Element Plus
- 部署：Docker + Nginx

## 你的任务

### 1. 输出项目宪法文档
创建 `docs/00_project_charter.md`，包含：

#### 1.1 V1 范围定义
- 核心功能清单（用户端购物、支付、订单管理；CMS端商品/订单/营销管理）
- 明确列出**不属于V1的功能**（如：分销系统、直播带货、拼团秒杀）
- 核心业务闭环描述：用户浏览→加购→下单→支付→发货→收货→完成

#### 1.2 非目标（V1不做的功能）
列出所有V1阶段不做的功能，避免后续开发中范围蔓延

#### 1.3 技术栈冻结声明
- 锁定：Koa框架、Prisma ORM、MySQL、Redis
- 禁止引入：Express（已废弃）、Sequelize（不用）、其他非必要框架

#### 1.4 项目边界
- 三端分离原则：creative-mall（小程序）、creative-mall-server（后端）、creative-mall-cms（后台）
- 禁止跨域顺手重构

### 2. 输出架构决策记录
创建 `docs/00_architecture_decisions.md`，包含：

#### 2.1 已确认的技术选型
| 决策项 | 选择 | 理由 |
|--------|------|------|
| 后端框架 | Koa 2.x | 轻量、洋葱模型中间件 |
| ORM | Prisma | 类型安全、自动迁移 |
| 数据库 | MySQL 8.0 | 关系型数据、成熟稳定 |
| 缓存 | Redis 7 | session、优惠券限流 |
| ... | ... | ... |

#### 2.2 禁止使用的技术
- Express（与Koa冲突，已废弃）
- 任何未经授权的前端框架
- 任何未经授权的后端框架

### 3. 输出验收门禁清单
创建 `docs/00_acceptance_gates.md`，包含：

#### 3.1 六大海盗门禁（每个功能开发必须通过）
1. 后端 build 通过
2. 后端 test 通过
3. 前台 build:h5 通过
4. CMS build 通过
5. OpenAPI契约检查通过
6. 至少一条跨端 smoke 测试通过

#### 3.2 阶段验收标准
- Stage 0 验收：项目宪法、ADR、门禁清单文档存在且完整
- Stage 4-8 验收：每个业务域必须同时交付后端+前端+CMS+测试

### 4. 输出术语表
创建 `docs/00_glossary.md`，统一项目中的术语定义：
- 订单状态码映射
- 支付状态码映射
- 用户角色定义
- 优惠券类型定义

### 5. 识别历史歧义路径
扫描当前仓库，标注以下问题：
- 已废弃但未被清理的脚本
- 过期的环境变量模板
- 与当前架构不一致的旧文档
- Express/Sequelize 相关残留代码

## 限制
- 只允许创建/修改 `docs/` 目录下的文件
- 不允许生成实现代码
- 不允许扩展 V2 需求
- 所有文档必须使用中文

## 完成后必须验证
- [ ] `docs/00_project_charter.md` 存在且内容完整
- [ ] `docs/00_architecture_decisions.md` 存在且技术选型已冻结
- [ ] `docs/00_acceptance_gates.md` 存在且包含6个门禁
- [ ] `docs/00_glossary.md` 存在且术语统一
- [ ] 扫描报告标注了历史歧义路径位置
```

---

## Stage 1：工程基线

**目标**：让仓库具备稳定启动和构建能力，新人按文档能独立启动。

### 阶段目标
1. 统一三端启动命令和构建命令
2. 修复启动脚本、环境变量模板、README中的错误和过期路径
3. 让新人能按文档独立启动
4. 确保 Windows PowerShell 下可以执行

### 提示词

```
你是工程基线代理。目标不是开发功能，而是让仓库具备稳定启动和构建能力。

## 项目结构
```
creative-mall/              # 前端小程序
creative-mall-server/       # 后端服务
creative-mall-cms/           # CMS后台
docker-compose.yml           # 开发环境
docker-compose.prod.yml      # 生产环境
scripts/                     # 启动脚本
docs/                        # 文档
```

## 你的任务

### 1. 清点三端命令
审查以下三个模块的 package.json，确认以下命令是否存在且正确：

#### creative-mall-server
- [ ] `npm run dev` - 开发服务器
- [ ] `npm run build` - 生产构建
- [ ] `npm run prisma:generate` - 生成Prisma Client
- [ ] `npm run prisma:migrate` - 数据库迁移
- [ ] `npm run prisma:seed` - 种子数据

#### creative-mall
- [ ] `npm run dev:h5` - H5开发
- [ ] `npm run dev:mp-weixin` - 小程序开发
- [ ] `npm run build:h5` - H5构建
- [ ] `npm run build:mp-weixin` - 小程序构建

#### creative-mall-cms
- [ ] `npm run dev` - 开发服务器
- [ ] `npm run build` - 生产构建

### 2. 修复环境变量模板
检查并修复 `.env.example`，确保包含：

```env
# 数据库
DATABASE_URL=mysql://user:password@localhost:3306/creative_mall

# Redis
REDIS_URL=redis://localhost:6379

# 微信支付（占位符）
WX_PAY_APP_ID=your_app_id
WX_PAY_MCH_ID=your_mch_id
WX_PAY_API_KEY=your_api_key
WX_PAY_CERT_PATH=/path/to/cert
WX_PAY_KEY_PATH=/path/to/key
WX_PAY_NOTIFY_URL=https://your-domain.com/api/pay/notify

# 对象存储
OSS_ACCESS_KEY_ID=your_key
OSS_ACCESS_KEY_SECRET=your_secret
OSS_BUCKET=your_bucket
OSS_REGION=your_region
```

### 3. 修复启动脚本
检查并修复 `scripts/start.ps1`，确保：
- Docker服务启动命令正确
- 三端依赖安装命令正确
- Prisma Client生成命令正确
- 启动顺序正确（数据库→后端→前端）

### 4. 更新 README
更新根目录 `README.md` 的"快速开始"部分，确保包含：
- 环境要求（Node.js >= 18、Docker Desktop）
- 初始化步骤（复制.env、执行start.ps1）
- 三端分别启动的命令
- 常见问题排查

### 5. 验证构建
修复完成后，必须验证以下命令在 Windows PowerShell 下可以执行：

```powershell
# 1. 启动数据库
docker compose up -d mysql redis

# 2. 后端构建
cd creative-mall-server; npm run build

# 3. 前端H5构建
cd creative-mall; npm run build:h5

# 4. CMS构建
cd creative-mall-cms; npm run build
```

## 限制
- 只允许修改根目录脚本、README、docs、.env.example、docker-compose相关文件
- 不要修改业务逻辑代码
- 必须保留 Windows PowerShell 可执行性
- 不要删除已有的正确内容

## 完成后必须验证
- [ ] `.env.example` 包含所有必要环境变量
- [ ] `scripts/start.ps1` 可在PowerShell下执行
- [ ] 后端 `npm run build` 成功
- [ ] 前端 `npm run build:h5` 成功
- [ ] CMS `npm run build` 成功
- [ ] README 文档更新完成
```

---

## Stage 2：数据模型与接口契约

**目标**：统一 schema 和 OpenAPI，让三端使用同一份契约理解。

### 阶段目标
1. 审查 route/controller/service 的调用关系
2. 找出不存在的方法、签名漂移、返回结构漂移
3. 输出统一的 OpenAPI 草案和错误码规范
4. 给出前台与 CMS 的请求层适配建议

### 提示词

```
你是契约代理。请以 Prisma schema 和现有业务流程为基础，整理这个项目的统一接口契约。

## 项目结构
```
creative-mall-server/
├── prisma/schema.prisma    # 数据库schema
├── src/
│   ├── routes/             # 路由定义
│   ├── controllers/        # 控制器
│   └── services/           # 服务层
creative-mall/src/api/      # 前端API调用
creative-mall-cms/src/api/  # CMS API调用
docs/openapi.yaml           # 现有OpenAPI文档
```

## 你的任务

### 1. 审查后端接口签名
对照 `prisma/schema.prisma`，检查 `routes/`、`controllers/`、`services/` 中：

#### 1.1 方法签名一致性
- [ ] 路由参数与控制器参数一致
- [ ] 控制器返回值与路由响应一致
- [ ] 服务层方法签名与控制器调用一致

#### 1.2 返回结构标准化
检查每个API的返回格式，统一为：
```typescript
// 成功
{
  "code": 0,
  "message": "success",
  "data": { ... }
}

// 失败
{
  "code": 错误码,
  "message": "错误信息",
  "data": null
}
```

#### 1.3 错误码统一
在 `docs/01_error_codes.md` 中定义错误码：

| 错误码 | 含义 | HTTP Status |
|--------|------|-------------|
| 400 | 参数错误 | 400 |
| 401 | 未授权 | 401 |
| 403 | 禁止访问 | 403 |
| 404 | 资源不存在 | 404 |
| 500 | 服务器错误 | 500 |

### 2. 扫描签名漂移
使用 grep 搜索以下问题：

```bash
# 搜索 controller 中定义但未被 routes 调用的方法
# 搜索 service 中定义但未被 controller 调用的方法
# 搜索前端调用了但后端不存在的方法
```

列出所有漂移清单，格式：
```
[文件路径]:[行号] - 问题描述
```

### 3. 更新 OpenAPI 文档
更新 `docs/openapi.yaml`，确保：

#### 3.1 每个API包含
- 请求方法、路径
- 请求参数（query/path/body）
- 请求示例
- 响应结构
- 错误码说明

#### 3.2 示例格式
```yaml
/api/order/create:
  post:
    summary: 创建订单
    tags: [订单]
    requestBody:
      content:
        application/json:
          schema:
            type: object
            properties:
              addressId:
                type: integer
              items:
                type: array
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              properties:
                code:
                  type: integer
                message:
                  type: string
                data:
                  type: object
                  properties:
                    orderId:
                      type: integer
```

### 4. 输出契约文档
创建/更新以下文档：

#### 4.1 `docs/01_api_contracts.md`
- 按模块分类的API清单
- 每个API的完整签名
- 请求/响应示例

#### 4.2 `docs/01_schema_mapping.md`
- Prisma模型与API字段映射
- 枚举值说明（如订单状态、支付状态）

### 5. 前端适配建议
检查 `creative-mall/src/api/` 和 `creative-mall-cms/src/api/`：
- API调用层是否与后端接口一致
- 返回数据解析是否正确
- 错误处理是否统一

## 限制
- 先分析，再改代码
- 不要直接补页面
- 所有结论都要指向具体文件
- 不允许添加 as any 类型的假接口

## 完成后必须验证
- [ ] `docs/openapi.yaml` 包含所有API且格式正确
- [ ] `docs/01_error_codes.md` 存在且错误码统一
- [ ] `docs/01_api_contracts.md` 存在且完整
- [ ] `docs/01_schema_mapping.md` 存在且准确
- [ ] 无签名漂移（controller/service/route三者一致）
```

---

## Stage 3：设计系统与页面骨架

**目标**：统一设计token、状态组件和页面骨架，避免每个页面都重新拼。

### 阶段目标
1. 提炼设计 token（颜色、字体、间距）
2. 建立前台与 CMS 公共组件
3. 给页面统一四态：loading、empty、error、success
4. 业务页面不再手写重复结构

### 提示词

```
你是前端架构代理。请先构建设计系统和页面骨架，不接真实业务接口。

## 项目结构
```
creative-mall/src/
├── App.vue
├── pages/                  # 页面
├── components/             # 组件
├── styles/                 # 样式
│   └── variables.scss      # 设计token

creative-mall-cms/src/
├── views/                  # 页面
├── components/             # 组件
├── styles/                 # 样式
```

## 你的任务

### 1. 提取设计 Token
在 `creative-mall/src/styles/` 和 `creative-mall-cms/src/styles/` 下创建设计token文件：

#### 1.1 颜色系统
```scss
// colors.scss
:root {
  // 主色
  --color-primary: #e54d42;
  --color-primary-light: #ff6b63;
  --color-primary-dark: #c73b33;

  // 辅助色
  --color-success: #07c160;
  --color-warning: #ff9800;
  --color-error: #f5222d;

  // 中性色
  --color-text-primary: #333333;
  --color-text-secondary: #666666;
  --color-text-disabled: #999999;
  --color-border: #eeeeee;
  --color-bg: #f5f5f5;

  // 品牌色
  --color-wechat: #07c160;
}
```

#### 1.2 字体系统
```scss
// typography.scss
:root {
  --font-size-xs: 20rpx;
  --font-size-sm: 24rpx;
  --font-size-md: 28rpx;
  --font-size-lg: 32rpx;
  --font-size-xl: 36rpx;

  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-bold: 700;
}
```

#### 1.3 间距系统
```scss
// spacing.scss
:root {
  --spacing-xs: 8rpx;
  --spacing-sm: 16rpx;
  --spacing-md: 20rpx;
  --spacing-lg: 24rpx;
  --spacing-xl: 30rpx;
}
```

### 2. 创建公共状态组件

#### 2.1 Loading组件
```vue
<!-- components/Loading.vue -->
<template>
  <view class="loading-mask" v-if="show">
    <view class="loading-content">
      <view class="loading-icon"></view>
      <text class="loading-text">{{ text }}</text>
    </view>
  </view>
</template>
```

要求：
- 支持自定义加载文本
- 支持全屏/局部加载
- 动画流畅

#### 2.2 Empty组件
```vue
<!-- components/Empty.vue -->
<template>
  <view class="empty-state">
    <image class="empty-image" :src="image" mode="aspectFit" />
    <text class="empty-text">{{ text }}</text>
    <button v-if="buttonText" @click="handleClick">{{ buttonText }}</button>
  </view>
</template>
```

要求：
- 支持自定义图片、文字、按钮
- 提供默认空状态图片

#### 2.3 Error组件
```vue
<!-- components/Error.vue -->
<template>
  <view class="error-state">
    <image class="error-image" :src="image" mode="aspectFit" />
    <text class="error-text">{{ message }}</text>
    <button @click="handleRetry">重试</button>
  </view>
</template>
```

要求：
- 显示错误信息
- 提供重试按钮
- 支持自定义错误处理

### 3. 创建页面骨架模板

#### 3.1 通用页面模板
```vue
<!-- templates/PageSkeleton.vue -->
<template>
  <view class="page">
    <!-- 页面头部（可选） -->
    <slot name="header" />

    <!-- 主内容区 -->
    <view class="page-content">
      <!-- Loading态 -->
      <Loading v-if="status === 'loading'" :text="loadingText" />

      <!-- Empty态 -->
      <Empty
        v-else-if="status === 'empty'"
        :text="emptyText"
        :image="emptyImage"
        :buttonText="emptyButtonText"
        @click="handleEmptyClick"
      />

      <!-- Error态 -->
      <Error
        v-else-if="status === 'error'"
        :message="errorMessage"
        @retry="handleRetry"
      />

      <!-- Success态（正常内容） -->
      <slot v-else />
    </view>

    <!-- 页面底部（可选） -->
    <slot name="footer" />
  </view>
</template>
```

### 4. 规范现有页面
检查并规范化以下现有页面，确保它们使用统一的四态：
- 首页、分类页、商品详情页
- 购物车页
- 订单列表、订单详情页
- 用户中心页

每个页面必须支持：
1. **Loading态**：数据加载中显示loading动画
2. **Empty态**：无数据时显示空状态插画和引导
3. **Error态**：加载失败显示错误信息和重试按钮
4. **Success态**：正常显示业务内容

## 限制
- 不接真实API
- 不写Mock到运行时主路径
- 组件必须可复用，不接受页面内重复结构
- 优先复用已有组件风格，不另起炉灶

## 完成后必须验证
- [ ] 设计token文件存在且被正确引用
- [ ] Loading/Empty/Error组件存在且可复用
- [ ] PageSkeleton模板存在
- [ ] 现有核心页面都已应用四态模式
- [ ] 无页面内重复的loading/empty/error结构
```

---

## Stage 4：用户与登录纵切

**目标**：打通用户身份、登录态、管理员登录和地址管理。

### 阶段目标
1. 区分用户与管理员身份
2. 打通登录和地址CRUD
3. 补最小测试
4. 移除真实运行路径中的mock openid

### 提示词

```
你是用户系统 Builder Agent。请按"后端 + 前台 + CMS + 测试"完整闭环实现用户与登录纵切。

## 项目结构
```
creative-mall-server/src/
├── routes/auth.ts          # 登录路由
├── routes/user.ts          # 用户路由
├── controllers/authController.ts
├── controllers/userController.ts
├── services/authService.ts
├── services/userService.ts

creative-mall/src/
├── pages/user/login.vue    # 登录页
├── pages/user/index.vue    # 用户中心
├── pages/user/address.vue  # 地址管理
├── api/auth.ts
├── api/user.ts

creative-mall-cms/src/
├── views/login/index.vue   # 管理员登录
├── views/user/list.vue     # 用户管理
├── api/adminUser.ts
```

## 你的任务

### 1. 统一用户身份模型
区分两种用户：

#### 1.1 C端用户（微信小程序用户）
- 通过微信授权登录（wx.login获取openid）
- 无需注册，首次登录自动创建
- 使用JWT token维护登录态

#### 1.2 B端用户（CMS管理员）
- 用户名+密码登录
- 使用JWT token维护登录态
- 区分管理员角色（待扩展）

### 2. 后端实现

#### 2.1 微信登录（修复mock）
当前 `authService.ts` 中可能存在mock openid，需要修复：

```typescript
// 正确的微信登录流程
async function wechatLogin(code: string) {
  // 1. 用code换取openid（调用微信接口）
  const response = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
    params: {
      appid: process.env.WX_APP_ID,
      secret: process.env.WX_SECRET,
      js_code: code,
      grant_type: 'authorization_code'
    }
  });

  // 2. 用openid查找或创建用户
  let user = await prisma.user.findFirst({
    where: { openid: response.data.openid }
  });

  if (!user) {
    user = await prisma.user.create({
      data: { openid: response.data.openid }
    });
  }

  // 3. 生成JWT token
  return generateToken(user.id);
}
```

#### 2.2 确保以下API存在且正确
- [ ] POST `/api/auth/login` - 微信登录
- [ ] GET `/api/user/profile` - 获取用户信息
- [ ] PUT `/api/user/profile` - 更新用户信息
- [ ] GET `/api/user/address` - 获取地址列表
- [ ] POST `/api/user/address` - 添加地址
- [ ] PUT `/api/user/address/:id` - 更新地址
- [ ] DELETE `/api/user/address/:id` - 删除地址

### 3. 前台实现

#### 3.1 登录页（creative-mall/src/pages/user/login.vue）
- 调用微信授权获取code
- 调用后端登录接口
- 保存token到storage
- 登录成功后跳转

#### 3.2 用户中心（creative-mall/src/pages/user/index.vue）
- 显示用户信息
- 跳转地址管理、订单、优惠券等

#### 3.3 地址管理（creative-mall/src/pages/user/address.vue）
- 列表、添加、编辑、删除地址
- 设为默认地址

### 4. CMS实现

#### 4.1 管理员登录（creative-mall-cms/src/views/login/index.vue）
- 用户名+密码表单
- 调用后端登录接口
- 保存token到storage

#### 4.2 用户管理（creative-mall-cms/src/views/user/list.vue）
- 用户列表（分页）
- 用户详情（订单、积分等）

### 5. 测试覆盖

创建 `creative-mall-server/tests/auth.test.ts`：
```typescript
describe('用户认证', () => {
  test('微信登录 - 新用户自动创建', async () => {
    // 测试流程：code -> openid -> 创建用户 -> 返回token
  });

  test('微信登录 - 老用户直接登录', async () => {
    // 测试流程：code -> openid -> 查找用户 -> 返回token
  });

  test('JWT token验证', async () => {
    // 测试token有效性验证
  });

  test('地址CRUD', async () => {
    // 测试地址的增删改查
  });
});
```

## 限制
- 不允许在真实运行路径保留mock openid
- 用户与管理员权限边界必须明确
- 登录后可以进入对应界面
- 必须补充最小测试

## 完成后必须验证
- [ ] 后端登录接口无mock openid
- [ ] JWT token生成和验证正确
- [ ] 前台登录流程完整（微信授权 -> 登录 -> 跳转）
- [ ] CMS管理员登录完整（用户名密码 -> 登录 -> 跳转）
- [ ] 地址CRUD功能正常
- [ ] auth.test.ts 测试通过
```

---

## Stage 5：商品与分类纵切

**目标**：统一Product/Category/SKU，接通前台商品浏览和CMS商品管理。

### 阶段目标
1. 统一商品模型
2. 接通前台商品浏览
3. 接通CMS商品CRUD
4. 清理运行时商品Mock fallback

### 提示词

```
你是商品域 Builder Agent。请按业务纵切实现"分类 + 商品 + SKU + CMS商品管理"。

## 项目结构
```
creative-mall-server/src/
├── routes/category.ts
├── routes/product.ts
├── controllers/categoryController.ts
├── controllers/productController.ts
├── services/categoryService.ts
├── services/productService.ts

creative-mall/src/
├── pages/index/index.vue      # 首页
├── pages/category/index.vue   # 分类页
├── pages/product/detail.vue    # 商品详情
├── api/product.ts
├── api/category.ts

creative-mall-cms/src/
├── views/product/list.vue      # 商品列表
├── views/product/edit.vue      # 商品编辑
├── api/adminProduct.ts
```

## 你的任务

### 1. 统一数据模型
检查 `prisma/schema.prisma`，确保商品相关模型完整：

```prisma
model Category {
  id        Int       @id @default(autoincrement())
  name      String    # 分类名称
  parentId  Int?      # 父分类ID（一级分类为null）
  sort      Int       @default(0)  # 排序
  status    Int       @default(1)  # 状态：1启用 0禁用
  products  Product[] # 关联商品
}

model Product {
  id           Int       @id @default(autoincrement())
  name         String    # 商品名称
  categoryId   Int       # 分类ID
  category     Category  @relation(fields: [categoryId], references: [id])
  salePrice    Decimal   @db.Decimal(10, 2)  # 售价
  originalPrice Decimal?  @db.Decimal(10, 2) # 原价
  stock        Int       @default(0)         # 库存
  images       String    # JSON数组：["url1","url2"]
  description  String?   # 详情描述
  status      Int       @default(1)  # 状态：1上架 0下架
  skus        ProductSku[]
  orderItems   OrderItem[]
}

model ProductSku {
  id        Int       @id @default(autoincrement())
  productId Int
  product   Product   @relation(fields: [productId], references: [id])
  name      String    # SKU名称，如"颜色:红色|尺寸:XL"
  price     Decimal   @db.Decimal(10, 2)  # SKU价格
  stock     Int       @default(0)         # SKU库存
  image     String?   # SKU图片
}
```

### 2. 后端API

#### 确保以下API存在且正确：
- [ ] GET `/api/category/list` - 分类列表（树形结构）
- [ ] GET `/api/product/list` - 商品列表（分页、筛选）
- [ ] GET `/api/product/:id` - 商品详情（含SKU）
- [ ] GET `/api/product/search` - 商品搜索
- [ ] GET `/api/product/hot` - 热门商品
- [ ] POST `/api/admin/products` - CMS创建商品
- [ ] PUT `/api/admin/products/:id` - CMS更新商品
- [ ] DELETE `/api/admin/products/:id` - CMS删除商品
- [ ] PUT `/api/admin/products/:id/status` - CMS上下架

### 3. 前台实现

#### 3.1 首页（creative-mall/src/pages/index/index.vue）
- 轮播图
- 分类快捷入口
- 热门商品瀑布流
- 从API获取真实数据，删除示例商品

#### 3.2 分类页（creative-mall/src/pages/category/index.vue）
- 左侧分类导航
- 右侧商品列表
- 点击分类切换商品

#### 3.3 商品详情（creative-mall/src/pages/product/detail.vue）
- 商品图片轮播
- SKU选择
- 库存显示
- 加入购物车/立即购买
- 评价列表

### 4. CMS实现

#### 4.1 商品列表（creative-mall-cms/src/views/product/list.vue）
- 分页列表
- 筛选（分类、状态）
- 搜索（商品名称）
- 上下架操作

#### 4.2 商品编辑（creative-mall-cms/src/views/product/edit.vue）
- 基本信息编辑
- SKU管理（添加规格、设置价格库存）
- 图片上传
- 富文本描述

### 5. 清理Mock fallback
搜索并清理以下问题：
```bash
# 搜索可能存在的mock商品数据
grep -r "mockProduct\|示例商品\|testProduct" creative-mall/src/
```

## 限制
- 不允许新增临时示例商品数据进入真实页面
- 所有字段必须与schema和API文档一致
- 只处理商品域，不顺手改订单域
- 不允许运行时使用mock fallback

## 完成后必须验证
- [ ] 分类列表正确显示树形结构
- [ ] 商品列表分页正常
- [ ] 商品详情显示正确（含SKU选择）
- [ ] CMS可以完整CRUD商品
- [ ] 前台无mock商品数据
- [ ] 商品上下架功能正常
```

---

## Stage 6：购物车纵切

**目标**：让购物车状态、价格、勾选逻辑和订单确认页数据来源真正统一。

### 阶段目标
1. 实现购物车CRUD
2. 保证空态、正常态、编辑态一致
3. 为确认页提供唯一数据来源
4. 确认页不再写示例商品

### 提示词

```
你是购物车模块 Builder Agent。请实现购物车闭环，不要触碰支付和营销逻辑。

## 项目结构
```
creative-mall-server/src/
├── routes/cart.ts
├── controllers/cartController.ts
├── services/cartService.ts

creative-mall/src/
├── pages/cart/index.vue       # 购物车页
├── pages/order/confirm.vue     # 订单确认页
├── api/cart.ts

creative-mall-cms/src/          # CMS一般不涉及购物车管理
```

## 你的任务

### 1. 后端实现

#### 1.1 购物车数据模型
购物车数据存Redis（高性能）或MySQL：
```typescript
interface CartItem {
  id: number;
  userId: number;
  productId: number;
  skuId: number | null;
  quantity: number;
  selected: boolean;  // 是否勾选
  addedAt: Date;
}
```

#### 1.2 确保以下API存在：
- [ ] GET `/api/cart/list` - 获取购物车列表（含商品详情）
- [ ] POST `/api/cart/add` - 添加商品到购物车
- [ ] PUT `/api/cart/update` - 更新数量/选中状态
- [ ] DELETE `/api/cart/remove` - 删除商品
- [ ] DELETE `/api/cart/clear` - 清空购物车

#### 1.3 购物车逻辑
```typescript
// 添加购物车
async addToCart(userId: number, productId: number, skuId: number | null, quantity: number) {
  // 1. 验证商品和SKU存在
  // 2. 检查库存
  // 3. 如果已存在则累加数量，否则创建
  // 4. 返回购物车内容
}

// 获取购物车（关联商品详情用于展示）
async getCart(userId: number) {
  // 返回每个item关联的商品信息（名称、价格、图片、SKU）
}

// 更新勾选状态（用于结算）
async updateSelected(userId: number, itemIds: number[], selected: boolean) {
  // 批量更新勾选状态
}
```

### 2. 前台实现

#### 2.1 购物车页（creative-mall/src/pages/cart/index.vue）
三种状态：
- **空态**：购物车为空，显示"去逛逛"按钮
- **正常态**：商品列表，支持编辑数量、勾选、删除
- **编辑态**：支持多选、批量删除

关键逻辑：
- 计算选中商品的总价和数量
- 滑动删除
- 数量输入框

#### 2.2 订单确认页（creative-mall/src/pages/order/confirm.vue）
唯一数据来源：
- 从购物车页面跳转时，传递选中的商品ID
- 从商品详情立即购买时，传递商品信息
- **禁止在确认页写死示例商品**

数据流：
```
购物车页 -> [选中商品IDs] -> 确认页 -> [订单信息] -> 支付页
商品详情页 -> [商品信息] -> 确认页 -> [订单信息] -> 支付页
```

### 3. 清理重复逻辑
检查并清理以下问题：
- 确认页是否有重复的script代码
- 确认页是否有示例商品写死
- 是否有多个数据源同时存在

## 限制
- 不允许在确认页写示例商品
- 不允许复制第二套script逻辑
- 只修改购物车相关文件和明确列出的确认页桥接逻辑
- 不处理支付逻辑

## 完成后必须验证
- [ ] 购物车CRUD功能正常
- [ ] 购物车空态显示正确
- [ ] 购物车编辑态功能正常
- [ ] 确认页从购物车跳转数据正确
- [ ] 确认页从商品详情跳转数据正确
- [ ] 确认页无示例商品
- [ ] 确认页无重复script
```

---

## Stage 7：订单、支付、售后纵切

**目标**：围绕订单生命周期打通下单、支付、发货、收货、退款和CMS处理。

### 阶段目标
1. 统一订单状态机与方法签名
2. 实现前台订单页面
3. 实现CMS发货与退款处理
4. 补单元测试或集成测试

### 提示词

```
你是交易域 Builder Agent。请围绕订单生命周期完成"用户下单 -> 支付 -> 发货 -> 收货 -> 售后"的完整闭环。

## 项目结构
```
creative-mall-server/src/
├── routes/order.ts
├── controllers/orderController.ts
├── services/orderService.ts
├── services/payService.ts
├── services/stateMachine/         # 订单状态机

creative-mall/src/
├── pages/order/confirm.vue    # 订单确认
├── pages/order/payment.vue    # 支付页
├── pages/order/pay-result.vue # 支付结果
├── pages/order/list.vue       # 订单列表
├── pages/order/detail.vue     # 订单详情
├── api/order.ts

creative-mall-cms/src/
├── views/order/list.vue       # 订单列表
├── views/order/detail.vue     # 订单详情
├── api/adminOrder.ts
```

## 你的任务

### 1. 订单状态机定义

#### 1.1 状态枚举
```typescript
enum OrderStatus {
  PENDING_PAYMENT = 1,    // 待支付
  PENDING_SHIP = 2,       // 待发货
  PENDING_RECEIVE = 3,    // 待收货
  COMPLETED = 4,           // 已完成
  CANCELLED = 5,          // 已取消
  REFUNDING = 6,          // 退款中
  REFUNDED = 7            // 已退款
}

enum OrderStatusEvent {
  PAY = 'pay',            // 支付
  SHIP = 'ship',          // 发货
  RECEIVE = 'receive',    // 确认收货
  CANCEL = 'cancel',      // 取消
  TIMEOUT = 'timeout',    // 超时
  APPLY_REFUND = 'apply_refund',   // 申请退款
  APPROVE_REFUND = 'approve_refund', // 审核通过
  REJECT_REFUND = 'reject_refund'   // 审核拒绝
}
```

#### 1.2 状态流转规则
```
待支付 --[支付]--> 待发货 --[发货]--> 待收货 --[确认收货]--> 已完成
待支付 --[取消/超时]--> 已取消
待发货 --[申请退款]--> 退款中 --[审核通过]--> 已退款
待发货 --[申请退款]--> 退款中 --[审核拒绝]--> 待发货
```

### 2. 后端实现

#### 2.1 确保以下API存在且正确：
- [ ] POST `/api/order/create` - 创建订单
- [ ] GET `/api/order/list` - 订单列表（用户）
- [ ] GET `/api/order/:id` - 订单详情（用户）
- [ ] POST `/api/order/:id/pay` - 支付订单
- [ ] POST `/api/order/:id/cancel` - 取消订单
- [ ] POST `/api/order/:id/confirm` - 确认收货
- [ ] POST `/api/order/:id/refund` - 申请退款
- [ ] GET `/api/admin/orders` - 订单列表（CMS）
- [ ] POST `/api/admin/orders/:id/ship` - 发货
- [ ] POST `/api/admin/orders/:id/approve-refund` - 审批退款
- [ ] POST `/api/admin/orders/:id/reject-refund` - 拒绝退款

#### 2.2 订单创建逻辑
```typescript
async createOrder(userId: number, data: CreateOrderDTO) {
  // 1. 验证地址
  // 2. 验证商品和库存（SKU优先）
  // 3. 计算价格（总价、运费、优惠）
  // 4. 扣减库存
  // 5. 创建订单
  // 6. 清理购物车（如果来自购物车）
  return order;
}
```

#### 2.3 支付逻辑
```typescript
async payOrder(orderId: number, payType: number) {
  // 1. 验证订单状态
  // 2. 调用微信支付API
  // 3. 更新订单状态为待发货
  // 4. 记录支付信息
}
```

### 3. 前台实现

#### 3.1 订单确认页（已存在，需检查）
- 地址选择
- 商品清单
- 优惠券选择
- 价格明细
- 提交订单

#### 3.2 支付页（creative-mall/src/pages/order/payment.vue）
- 订单信息展示
- 支付倒计时（30分钟）
- 支付方式选择
- 调用微信支付

#### 3.3 支付结果页（creative-mall/src/pages/order/pay-result.vue）
- 支付成功/失败展示
- 跳转到订单列表或详情

#### 3.4 订单列表（creative-mall/src/pages/order/list.vue）
- 状态筛选（全部/待支付/待发货/待收货/已完成）
- 订单卡片展示

#### 3.5 订单详情（creative-mall/src/pages/order/detail.vue）
- 完整订单信息
- 状态流转展示
- 物流信息（待发货时显示待发货）
- 操作按钮（取消/确认收货/申请退款）

### 4. CMS实现

#### 4.1 订单列表（creative-mall-cms/src/views/order/list.vue）
- 订单搜索（订单号、用户手机）
- 状态筛选
- 时间范围筛选
- 导出功能

#### 4.2 订单详情（creative-mall-cms/src/views/order/detail.vue）
- 订单完整信息
- 用户信息
- 商品信息
- 状态操作（发货/审批退款）

#### 4.3 发货功能
```typescript
// 点击发货后
async shipOrder(orderId: number, expressNo: string) {
  // 1. 验证订单状态
  // 2. 更新物流单号
  // 3. 状态流转到待收货
}
```

#### 4.4 退款审批功能
```typescript
// 审批退款
async approveRefund(orderId: number, approved: boolean, reason?: string) {
  if (approved) {
    // 1. 调用微信退款API
    // 2. 恢复库存
    // 3. 状态流转到已退款
  } else {
    // 1. 状态流转回待发货
  }
}
```

### 5. 测试覆盖

创建 `creative-mall-server/tests/orderStateMachine.test.ts`：
```typescript
describe('订单状态机', () => {
  test('待支付 -> 支付 -> 待发货', () => {
    // 验证支付后状态正确
  });

  test('待支付 -> 超时 -> 已取消', () => {
    // 验证超时自动取消
  });

  test('待发货 -> 申请退款 -> 退款中', () => {
    // 验证退款申请
  });

  test('退款中 -> 审核通过 -> 已退款', () => {
    // 验证退款流程
  });

  test('非法状态转换被拒绝', () => {
    // 验证状态机校验
  });
});
```

## 限制
- 不允许使用假接口假装支付完成
- 不允许通过 as any 或默认值掩盖状态机错误
- 订单状态机必须有测试覆盖
- controller/service/test必须完全对齐

## 完成后必须验证
- [ ] 订单状态机定义完整
- [ ] 订单创建流程正确
- [ ] 支付流程完整（调用真实微信支付或完善Mock）
- [ ] 前台订单页面完整（列表/详情/支付/结果）
- [ ] CMS订单管理完整（列表/详情/发货/退款）
- [ ] 状态机测试通过
- [ ] 无as any掩盖的状态机错误
```

---

## Stage 8：营销与资产纵切

**目标**：把积分、优惠券、营销分析从多张表变成一致的前后台规则系统。

### 阶段目标
1. 统一营销数据模型和规则
2. 修正前台与CMS的请求契约
3. 打通资产页、使用逻辑与分析页
4. 领取、使用、过期规则清楚

### 提示词

```
你是营销模块 Builder Agent。请完成积分、优惠券、用户资产的统一闭环。

## 项目结构
```
creative-mall-server/src/
├── routes/coupon.ts
├── routes/points.ts
├── routes/marketing/          # 营销模块
│   ├── couponTemplate.ts
│   ├── pointsRule.ts
│   └── promotion.ts
├── services/couponService.ts
├── services/pointsService.ts
├── services/marketing/

creative-mall/src/
├── pages/coupon/               # 优惠券页
├── pages/points/index.vue      # 积分页
├── pages/points-exchange/      # 积分兑换
├── api/coupon.ts
├── api/points.ts

creative-mall-cms/src/
├── views/marketing/            # 营销管理
│   ├── coupon.vue              # 优惠券管理
│   ├── coupon-template.vue     # 优惠券模板
│   ├── points.vue              # 积分管理
│   ├── points-rule.vue         # 积分规则
│   ├── promotion.vue           # 促销活动
│   └── analytics.vue           # 数据分析
```

## 你的任务

### 1. 数据模型统一

#### 1.1 优惠券模板
```prisma
model CouponTemplate {
  id            Int       @id @default(autoincrement())
  name          String    # 模板名称
  type          String    # 'fixed'-满减 'percentage'-折扣
  discountValue Decimal   @db.Decimal(10, 2)  # 优惠金额或折扣率
  minAmount     Decimal   @db.Decimal(10, 2)  # 最低消费金额
  totalCount    Int       # 发放总量
  receivedCount Int       @default(0)  # 已领取数量
  perUserLimit  Int       @default(1)  # 每人限领
  startTime     DateTime  # 开始时间
  endTime       DateTime  # 结束时间
  status        String    @default('active')  # 状态
  isNewUser     Boolean   @default(false)  # 是否新人券
  createdAt     DateTime  @default(now())
}

model UserCoupon {
  id              Int       @id @default(autoincrement())
  userId          Int
  couponTemplateId Int
  couponTemplate   CouponTemplate @relation(...)
  status          String    @default('unused')  # unused-used-expired
  receivedAt      DateTime  @default(now())
  usedAt          DateTime?
  orderId         Int?      # 使用该券的订单
}
```

#### 1.2 积分规则
```prisma
model PointsRule {
  id        Int      @id @default(autoincrement())
  event     String   # 事件：order_pay-give, order_cancel-deduct
  points    Int      # 积分数量（正数给，负数扣）
  description String  # 规则描述
  status    Int      @default(1)  # 启用状态
}

model PointsRecord {
  id        Int      @id @default(autoincrement())
  userId    Int
  event     String   # 事件类型
  points    Int      # 积分变动
  balance   Int      # 变动后余额
  orderId   Int?     # 关联订单
  createdAt DateTime @default(now())
}
```

### 2. 后端API

#### 优惠券
- [ ] GET `/api/coupon/list` - 用户可领取的优惠券
- [ ] GET `/api/coupon/user` - 用户已领取的优惠券
- [ ] POST `/api/coupon/receive` - 领取优惠券
- [ ] GET `/api/coupon/:id` - 优惠券详情

#### CMS优惠券管理
- [ ] GET `/api/marketing/coupons/templates` - 模板列表
- [ ] POST `/api/marketing/coupons/templates` - 创建模板
- [ ] PUT `/api/marketing/coupons/templates/:id` - 更新模板
- [ ] DELETE `/api/marketing/coupons/templates/:id` - 删除模板
- [ ] POST `/api/marketing/coupons/grant` - 批量发放

#### 积分
- [ ] GET `/api/points/detail` - 积分余额和明细
- [ ] POST `/api/points/exchange` - 积分兑换商品

#### CMS积分管理
- [ ] GET `/api/marketing/points/rules` - 积分规则列表
- [ ] POST `/api/marketing/points/rules` - 创建规则
- [ ] PUT `/api/marketing/points/rules/:id` - 更新规则
- [ ] POST `/api/marketing/points/grant` - 手动发放积分

### 3. 前台实现

#### 3.1 优惠券页
- 可领取优惠券列表
- 已领取优惠券列表（未使用/已使用/已过期）
- 领取按钮和领取限制提示

#### 3.2 积分页
- 当前积分余额
- 积分明细列表（收入/支出）
- 积分规则说明

#### 3.3 积分兑换
- 可兑换商品列表
- 兑换确认和积分扣除

### 4. CMS实现

#### 4.1 优惠券模板管理
- 模板CRUD
- 发放记录
- 使用统计

#### 4.2 积分规则管理
- 规则CRUD
- 手动发放/扣除积分
- 积分记录查询

#### 4.3 数据分析
- 优惠券使用率
- 积分收支统计
- 促销活动效果

### 5. 规则校验

#### 5.1 优惠券使用规则
```typescript
function canUseCoupon(userCoupon: UserCoupon, orderAmount: number): boolean {
  const template = userCoupon.couponTemplate;
  const now = new Date();

  // 检查状态
  if (userCoupon.status !== 'unused') return false;

  // 检查时间
  if (now < template.startTime || now > template.endTime) return false;

  // 检查最低消费
  if (orderAmount < template.minAmount) return false;

  // 检查库存
  if (template.receivedCount >= template.totalCount) return false;

  return true;
}
```

#### 5.2 积分变动规则
```typescript
// 订单支付时赠送积分
async function givePointsForOrder(userId: number, orderId: number, amount: number) {
  const rules = await prisma.pointsRule.findMany({
    where: { event: 'order_pay', status: 1 }
  });

  for (const rule of rules) {
    await prisma.pointsRecord.create({
      data: {
        userId,
        event: 'order_pay',
        points: Math.floor(amount * rule.points / 100),  // 按比例
        balance: await calculateBalance(userId),
        orderId
      }
    });
  }
}

// 订单取消时扣除积分
async function deductPointsForCancel(userId: number, orderId: number) {
  const records = await prisma.pointsRecord.findMany({
    where: { userId, orderId }
  });

  for (const record of records) {
    await prisma.pointsRecord.create({
      data: {
        userId,
        event: 'order_cancel',
        points: -record.points,
        balance: await calculateBalance(userId),
        orderId
      }
    });
  }
}
```

## 限制
- 不允许只修CMS页面表面报错
- 必须先确认request层返回结构，再改页面
- 不要扩展分销、直播等V2需求
- 前后台字段必须一致

## 完成后必须验证
- [ ] 优惠券领取、使用、过期规则清楚
- [ ] 积分获取、消费、明细规则清楚
- [ ] 前台与CMS字段一致
- [ ] 营销分析页数据准确
- [ ] 优惠券模板管理功能完整
- [ ] 积分规则管理功能完整
```

---

## Stage 9：测试、回归与发布

**目标**：把项目从能开发，推进到能持续迭代。

### 阶段目标
1. 定义必须覆盖的核心链路
2. 补关键服务和状态机测试
3. 建立smoke与release checklist
4. 确保每次AI修改都能回归

### 提示词

```
你是质量保障代理。请为当前项目建立最小但可靠的测试与发布门禁。

## 项目结构
```
creative-mall-server/
├── tests/                    # 测试文件
│   ├── orderStateMachine.test.ts
│   ├── orderService.test.ts
│   └── ...
├── prisma/schema.prisma

creative-mall/                # 前端
creative-mall-cms/            # CMS
```

## 你的任务

### 1. 定义核心链路

必须覆盖以下核心链路（按优先级）：

#### P0 - 交易闭环链路
```
登录 -> 浏览商品 -> 加购 -> 下单 -> 支付 -> 发货 -> 确认收货 -> 完成
```

#### P0 - 订单状态机链路
```
待支付 -> 支付 -> 待发货 -> 发货 -> 待收货 -> 确认收货 -> 已完成
待支付 -> 取消 -> 已取消
待发货 -> 申请退款 -> 退款中 -> 审核通过 -> 已退款
```

#### P1 - 营销链路
```
领取优惠券 -> 下单使用优惠券 -> 积分获得 -> 积分兑换
```

#### P1 - CMS链路
```
管理员登录 -> 商品管理 -> 订单管理 -> 发货 -> 数据统计
```

### 2. 补关键测试

#### 2.1 订单状态机测试（已有，检查完整性）
确保测试覆盖：
- [ ] 所有合法状态转换
- [ ] 所有非法状态转换拒绝
- [ ] 状态历史记录完整
- [ ] 并发状态转换处理

#### 2.2 订单服务测试
```typescript
// creative-mall-server/tests/orderService.test.ts
describe('订单服务', () => {
  test('创建订单 - 正常流程', async () => {
    // 1. 准备数据（用户、地址、商品）
    // 2. 调用createOrder
    // 3. 验证订单创建成功
    // 4. 验证库存扣减
  });

  test('创建订单 - 库存不足', async () => {
    // 验证库存不足时订单创建失败
  });

  test('取消订单 - 恢复库存', async () => {
    // 验证取消后库存恢复
  });

  test('取消订单 - 返还优惠券', async () => {
    // 验证取消后优惠券返还
  });
});
```

#### 2.3 营销服务测试
```typescript
// creative-mall-server/tests/marketing.test.ts
describe('营销服务', () => {
  test('优惠券领取 - 正常', async () => {
    // 验证领取成功
  });

  test('优惠券领取 - 超出限制', async () => {
    // 验证超出限领时被拒绝
  });

  test('积分获取 - 订单支付', async () => {
    // 验证支付后积分正确发放
  });

  test('积分扣除 - 订单取消', async () => {
    // 验证取消后积分正确扣除
  });
});
```

### 3. 建立Smoke测试

#### 3.1 后端Smoke（creative-mall-server/smoke-test.js）
```javascript
const axios = require('axios');

async function smokeTest() {
  const baseUrl = 'http://localhost:3000/api';
  let passed = 0;
  let failed = 0;

  // 1. 健康检查
  try {
    const res = await axios.get(`${baseUrl}/health`);
    console.log('✓ 健康检查');
    passed++;
  } catch (e) {
    console.log('✗ 健康检查失败');
    failed++;
  }

  // 2. 分类列表
  try {
    const res = await axios.get(`${baseUrl}/category/list`);
    if (res.data.code === 0) {
      console.log('✓ 分类列表');
      passed++;
    }
  } catch (e) {
    console.log('✗ 分类列表失败');
    failed++;
  }

  // 3. 商品列表
  try {
    const res = await axios.get(`${baseUrl}/product/list`);
    if (res.data.code === 0) {
      console.log('✓ 商品列表');
      passed++;
    }
  } catch (e) {
    console.log('✗ 商品列表失败');
    failed++;
  }

  console.log(`\nSmoke测试结果: ${passed}通过, ${failed}失败`);
  process.exit(failed > 0 ? 1 : 0);
}

smokeTest();
```

#### 3.2 前端Smoke脚本（scripts/smoke-test-fe.ps1）
```powershell
# 前端Smoke测试
# 检查关键页面是否能正常构建和访问

Write-Host "开始前端Smoke测试..."

# 1. 构建测试
npm run build:h5
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ H5构建失败"
    exit 1
}
Write-Host "✓ H5构建成功"

# 2. 检查关键文件是否存在
$requiredFiles = @(
    "dist/build/h5/index.html",
    "dist/build/h5/js/app.js"
)

foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Write-Host "✓ $file 存在"
    } else {
        Write-Host "✗ $file 不存在"
        exit 1
    }
}

Write-Host "前端Smoke测试通过"
```

### 4. 发布检查清单

创建 `quality-assurance/RELEASE_CHECKLIST.md`：

```markdown
# 发布前检查清单

## 必须通过的门禁

### 1. 后端构建
- [ ] `cd creative-mall-server && npm run build` 成功

### 2. 后端测试
- [ ] `npm test` 所有测试通过
- [ ] 订单状态机测试通过
- [ ] 订单服务测试通过
- [ ] 营销服务测试通过

### 3. 前端构建
- [ ] `cd creative-mall && npm run build:h5` 成功
- [ ] `cd creative-mall && npm run build:mp-weixin` 成功

### 4. CMS构建
- [ ] `cd creative-mall-cms && npm run build` 成功

### 5. Smoke测试
- [ ] 后端Smoke测试通过
- [ ] 前端Smoke测试通过

### 6. OpenAPI契约
- [ ] 所有API文档与实现一致

## 核心链路验证

### 交易闭环
- [ ] 用户可以完成下单流程
- [ ] 订单状态机流转正确
- [ ] 支付流程完整

### 营销功能
- [ ] 优惠券领取和使用正常
- [ ] 积分获取和扣除正常

## 注意事项
- 必须在本地完成所有检查后再提交
- CI/CD会自动运行这些检查
- 任何一项失败都必须修复后重试
```

## 限制
- 不为了凑覆盖率写无意义测试
- 必须优先覆盖交易闭环和高风险契约
- 测试必须是可执行的，不是伪测试

## 完成后必须验证
- [ ] 核心链路测试覆盖完整
- [ ] 订单状态机测试通过
- [ ] 订单服务测试通过
- [ ] 营销服务测试通过
- [ ] 后端Smoke测试脚本存在且可执行
- [ ] 前端Smoke测试脚本存在且可执行
- [ ] 发布检查清单存在且完整
```

---

## Stage 10：部署、监控与交接

**目标**：把项目整理成可以部署、交接、运维的状态。

### 阶段目标
1. 校准部署文档和环境变量
2. 补日志、监控、备份、排障建议
3. 整理新人接手文档
4. 确保本地、测试、生产变量分离

### 提示词

```
你是交付代理。请把当前项目整理成可以部署、可以交接、可以运维的状态。

## 项目结构
```
docker-compose.yml          # 开发环境
docker-compose.prod.yml     # 生产环境
docker-compose.test.yml     # 测试环境
deploy/                     # 部署配置
docs/                       # 文档
```

## 你的任务

### 1. 环境变量分离

#### 1.1 开发环境（.env）
```env
# 数据库 - 开发
DATABASE_URL=mysql://root:root@mysql:3306/creative_mall_dev

# Redis - 开发
REDIS_URL=redis://redis:6379

# 微信支付 - 开发（沙箱）
WX_PAY_APP_ID=dev_app_id
WX_PAY_MCH_ID=dev_mch_id

# 微信登录 - 开发
WX_APP_ID=dev_app_id
WX_SECRET=dev_secret
```

#### 1.2 测试环境（.env.test）
```env
# 数据库 - 测试（独立端口）
DATABASE_URL=mysql://root:root@localhost:3307/creative_mall_test

# Redis - 测试（独立端口）
REDIS_URL=redis://localhost:6380

# 其他配置使用测试专用
```

#### 1.3 生产环境（.env.production）
```env
# 数据库 - 生产（外部托管）
DATABASE_URL=mysql://prod_user:prod_password@prod-host:3306/creative_mall

# Redis - 生产
REDIS_URL=redis://prod-redis:6379

# 微信支付 - 生产（真实商户）
WX_PAY_APP_ID=prod_app_id
WX_PAY_MCH_ID=prod_mch_id
WX_PAY_API_KEY=prod_api_key
WX_PAY_CERT_PATH=/path/to/prod/cert
WX_PAY_KEY_PATH=/path/to/prod/key
WX_PAY_NOTIFY_URL=https://your-domain.com/api/pay/notify

# OSS - 生产
OSS_ACCESS_KEY_ID=prod_key
OSS_ACCESS_KEY_SECRET=prod_secret
OSS_BUCKET=prod-bucket
OSS_REGION=prod-region
```

### 2. Docker配置检查

#### 2.1 docker-compose.yml（开发）
```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    ports:
      - "3306:3306"
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: creative_mall_dev

  redis:
    image: redis:7
    ports:
      - "6379:6379"
```

#### 2.2 docker-compose.prod.yml（生产）
- 使用外部数据库服务
- 配置健康检查
- 配置日志轮转
- 配置数据持久化

### 3. 部署文档

更新 `docs/DEPLOY.md`，包含：

#### 3.1 部署前准备
- 服务器要求（配置、网络）
- 域名和SSL证书
- 第三方服务申请（微信支付、OSS）

#### 3.2 部署步骤
```markdown
## Docker部署

1. 拉取代码
```bash
git clone <repo>
cd creative-mall
```

2. 配置环境变量
```bash
cp .env.example .env
# 编辑.env填入生产环境配置
```

3. 启动服务
```bash
docker-compose -f docker-compose.prod.yml up -d
```

4. 初始化数据库
```bash
docker exec -it creative-mall-server npm run prisma:migrate
docker exec -it creative-mall-server npm run prisma:seed
```

## Nginx配置
- 反向代理到后端服务
- 静态文件缓存
- SSL配置
```

### 4. 运维文档

创建/更新 `docs/OPERATIONS.md`：

#### 4.1 日志管理
```markdown
## 日志位置
- 后端日志：docker logs creative-mall-server
- Nginx日志：/var/log/nginx/

## 日志分析
```bash
# 查看错误日志
docker logs creative-mall-server --tail 100 | grep ERROR

# 查看访问日志
tail -f /var/log/nginx/access.log
```
```

#### 4.2 监控建议
```markdown
## 必做监控
1. 后端API响应时间（<500ms）
2. 后端API错误率（<1%）
3. 数据库连接数
4. Redis内存使用
5. 磁盘使用率

## 建议监控
1. 微信支付成功率
2. 订单转化率
3. 库存预警
```

#### 4.3 备份策略
```markdown
## 数据库备份
```bash
# 每日凌晨3点执行
docker exec mysql mysqldump -u root -p creative_mall > backup_$(date +%Y%m%d).sql
```

## 备份保留
- 每日备份保留30天
- 每月备份保留12个月
```

#### 4.4 故障排查
```markdown
## 常见问题

### 后端无法启动
1. 检查数据库连接
2. 检查环境变量
3. 查看日志

### 前端无法访问
1. 检查Nginx配置
2. 检查静态文件路径
3. 检查CORS配置

### 支付失败
1. 检查微信支付配置
2. 检查商户号状态
3. 查看支付日志
```

### 5. 新人接手文档

确保 `docs/ONBOARDING.md` 包含：

#### 5.1 开发环境搭建
```markdown
## 第一步：安装工具
- Node.js >= 18
- Docker Desktop
- Git

## 第二步：克隆代码
```bash
git clone <repo>
cd creative-mall
```

## 第三步：启动数据库
```bash
docker compose up -d mysql redis
```

## 第四步：安装依赖
```bash
npm install
cd creative-mall-server && npm install
cd ../creative-mall && npm install
cd ../creative-mall-cms && npm install
```

## 第五步：启动开发服务
```bash
# 终端1 - 后端
cd creative-mall-server && npm run dev

# 终端2 - 前端
cd creative-mall && npm run dev:h5

# 终端3 - CMS
cd creative-mall-cms && npm run dev
```
```

#### 5.2 常见问题
- 环境变量配置问题
- 端口占用问题
- 数据库连接问题

### 6. 验收检查

创建 `docs/FINAL_ACCEPTANCE.md`：

```markdown
# 最终验收确认

## 验收标准

### 1. 环境分离
- [ ] 本地、测试、生产变量分离
- [ ] 支付、上传、Redis、数据库配置独立

### 2. 部署就绪
- [ ] Docker配置正确
- [ ] Nginx配置正确
- [ ] 部署文档完整

### 3. 运维就绪
- [ ] 日志管理配置
- [ ] 监控建议完整
- [ ] 备份策略明确

### 4. 交接就绪
- [ ] 新人可按文档独立搭建环境
- [ ] 运维人员可按文档独立部署
- [ ] 所有配置已文档化
```

## 限制
- 不改业务需求
- 不生成与当前仓库结构不符的虚假部署说明
- 必须保证文档与实际配置一致

## 完成后必须验证
- [ ] 三套环境变量模板存在且正确分离
- [ ] Docker配置正确
- [ ] 部署文档完整且可执行
- [ ] 运维文档完整
- [ ] 新人接手文档完整
- [ ] 最终验收文档存在
```

---

## 使用说明

### 如何使用这些提示词

1. **按顺序执行**：建议按Stage 0-10的顺序执行
2. **单个执行**：也可以根据项目当前状态选择某个Stage执行
3. **验证通过**：每个Stage执行后必须验证所有checkbox项
4. **记录问题**：如果发现与预期不符的问题，记录下来继续处理

### 验证流程

每个Stage完成后，执行以下验证：

```bash
# 1. 构建验证
cd creative-mall-server && npm run build
cd creative-mall && npm run build:h5
cd creative-mall-cms && npm run build

# 2. 测试验证
cd creative-mall-server && npm test

# 3. Smoke验证
node smoke-test.js
```

### 常见问题

**Q: 如果某个Stage已经部分完成怎么办？**
A: 该Stage的提示词会先分析现状，然后只修复缺失的部分。

**Q: 如果发现新的问题怎么办？**
A: 记录到 `easysdd/issues/` 目录，然后继续当前Stage。

**Q: 是否可以并行执行多个Stage？**
A: 不建议，业务域Stage（如Stage 4-8）之间可能有依赖，建议按顺序执行。

---

*文档版本：1.0*
*最后更新：2026-04-24*
