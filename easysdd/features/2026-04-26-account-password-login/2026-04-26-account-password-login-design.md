---
doc_type: design
slug: account-password-login
date: 2026-04-26
status: approved
---

# 账户密码登录功能设计方案

## 需求摘要
在商城前端添加账户密码登录方式，允许用户使用邮箱ID和密码进行登录。核心行为：用户进入登录页面，选择账户密码登录方式，输入邮箱和密码，系统验证后登录。明确的"不做什么"：不替换或移除现有的微信登录方式，两种登录方式并存；不实现复杂的第三方OAuth集成；不涉及支付相关功能。

## 设计方案

### 一、用户界面设计

#### 1. 登录页面改造（根据用户补充需求调整）
在现有 `creative-mall/src/pages/user/login.vue` 基础上改造为**登录方式选择页面**：

**方案：登录方式选择页**
- 顶部显示商城Logo和标题
- 中间区域显示两种登录方式选择：
  1. **微信一键登录**（现有功能，保持原样）
  2. **账户密码登录**（新增功能，跳转到账户密码登录页面）
- 底部显示用户协议和隐私政策链接
- **新增"注册账号"入口**：在账户密码登录页面底部添加"没有账号？立即注册"链接

**用户流程优化**：
- **新用户流程**：登录页面 → 选择"账户密码登录" → 看到"没有账号？立即注册" → 点击注册
- **老用户流程**：登录页面 → 选择"账户密码登录" → 输入邮箱密码登录
- **微信用户流程**：登录页面 → 选择"微信一键登录" → 保持现有流程不变

#### 2. 账户密码登录页面
新建页面 `creative-mall/src/pages/user/email-login.vue`：
- 邮箱输入框（带格式验证）
- 密码输入框（显示/隐藏密码切换）
- "忘记密码？"链接
- **"没有账号？立即注册"链接**（关键新增入口）
- 登录按钮
- 返回上一页按钮

#### 3. 注册流程页面
新建注册页面 `creative-mall/src/pages/user/register.vue`：
- 邮箱输入框
- 密码输入框（带强度提示）
- 确认密码输入框
- 邮箱验证码输入框（可选）
- 用户协议勾选框
- **"已有账号？立即登录"链接**
- 注册按钮

### 二、后端API设计

#### 1. 新增API接口

**POST /api/auth/email-login**
- 功能：邮箱密码登录
- 请求体：
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- 成功响应：
  ```json
  {
    "code": 0,
    "message": "登录成功",
    "data": {
      "token": "jwt_token_here",
      "user": {
        "id": 1,
        "email": "user@example.com",
        "nickname": "用户昵称",
        "avatar": "头像URL"
      }
    }
  }
  ```
- 失败响应：
  ```json
  {
    "code": 400,
    "message": "邮箱或密码错误"
  }
  ```

**POST /api/auth/email-register**
- 功能：邮箱密码注册
- 请求体：
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "nickname": "用户昵称",
    "verificationCode": "123456"  // 可选
  }
  ```
- 成功响应：返回用户信息和token

**POST /api/auth/send-verification-code**
- 功能：发送邮箱验证码
- 请求体：
  ```json
  {
    "email": "user@example.com",
    "type": "register"  // 或 "reset-password"
  }
  ```

**POST /api/auth/reset-password**
- 功能：重置密码
- 请求体：
  ```json
  {
    "email": "user@example.com",
    "verificationCode": "123456",
    "newPassword": "newpassword123"
  }
  ```

#### 2. 数据库设计

**User表新增字段**
```sql
ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN login_type ENUM('wechat', 'email') DEFAULT 'wechat';
```

**VerificationCode表（新表）**
```sql
CREATE TABLE verification_codes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  code VARCHAR(6) NOT NULL,
  type ENUM('register', 'reset-password') NOT NULL,
  expires_at DATETIME NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 三、安全设计

#### 1. 密码安全
- 使用bcrypt进行密码哈希（与现有admin密码处理一致）
- 密码强度要求：至少8位，包含字母和数字
- 密码加密存储，不存储明文

#### 2. 邮箱验证
- 注册时可选发送验证码（初期可先不实现，简化流程）
- 重要操作（如密码重置）必须验证邮箱

#### 3. JWT Token
- 复用现有的JWT认证机制
- 账户密码登录和微信登录返回相同格式的token

#### 4. 防暴力破解
- 登录失败次数限制
- 账户临时锁定机制

### 四、与现有系统的集成

#### 1. 用户统一管理
- 微信登录和账户密码登录共享同一张User表
- 微信用户首次使用邮箱登录时，需要绑定邮箱
- 邮箱用户首次使用微信登录时，需要绑定微信

#### 2. 数据迁移考虑
- 现有微信用户保持原有登录方式
- 新用户可以选择任意一种登录方式
- 同一个用户可以同时绑定微信和邮箱

#### 3. 接口兼容性
- 现有 `/api/user/profile` 等接口无需修改
- 现有认证中间件需要支持邮箱登录的token验证

### 五、前端实现方案

#### 1. 页面路由设计
**改造现有登录页面** `creative-mall/src/pages/user/login.vue`：
- 改造为登录方式选择页面
- 提供"微信一键登录"和"账户密码登录"两个入口

**新增页面**：
1. `creative-mall/src/pages/user/email-login.vue` - 账户密码登录页面
2. `creative-mall/src/pages/user/register.vue` - 注册页面  
3. `creative-mall/src/pages/user/reset-password.vue` - 找回密码页面

#### 2. 状态管理扩展
扩展 `creative-mall/src/stores/user.ts`：
- 新增 `emailLogin` action
- 新增 `emailRegister` action
- 新增 `sendVerificationCode` action
- 新增 `resetPassword` action

#### 3. API接口扩展
扩展 `creative-mall/src/api/user.ts`：
- 新增 `emailLogin` API
- 新增 `emailRegister` API
- 新增 `sendVerificationCode` API
- 新增 `resetPassword` API

#### 4. 路由配置
在 `creative-mall/src/pages.json` 中添加：
- 账户密码登录页面路由：`/pages/user/email-login`
- 注册页面路由：`/pages/user/register`
- 找回密码页面路由：`/pages/user/reset-password`

### 六、验收标准

1. **功能完整性**
   - [ ] 用户可以通过邮箱和密码登录
   - [ ] 用户可以通过邮箱和密码注册新账户
   - [ ] 用户可以重置密码
   - [ ] 微信登录功能保持正常
   - [ ] 两种登录方式可以并存

2. **用户体验**
   - [ ] 登录方式选择页面提供明确的微信登录和账户密码登录入口
   - [ ] **新用户可以直接选择"注册账号"**（关键需求）
   - [ ] 登录表单有清晰的输入验证提示
   - [ ] 密码强度有实时提示
   - [ ] 错误信息友好易懂
   - [ ] 加载状态有明确反馈
   - [ ] **"没有账号？立即注册"链接清晰可见**

3. **安全性**
   - [ ] 密码使用bcrypt加密存储
   - [ ] JWT token正常生成和验证
   - [ ] 防暴力破解机制生效
   - [ ] 敏感操作有日志记录

4. **兼容性**
   - [ ] 现有微信登录功能正常
   - [ ] 现有API接口正常工作
   - [ ] 数据库变更不影响现有功能

### 七、推进步骤

#### 阶段1：后端API开发（预计2天）
1. 数据库表结构变更
2. 实现邮箱登录API
3. 实现邮箱注册API
4. 实现验证码发送API
5. 实现密码重置API
6. 扩展认证中间件

#### 阶段2：前端界面开发（预计2天）
1. 改造现有登录页面为登录方式选择页面
2. 创建账户密码登录页面（/pages/user/email-login）
3. 创建注册页面（/pages/user/register）
4. 创建找回密码页面（/pages/user/reset-password）
5. 扩展状态管理
6. 扩展API接口

#### 阶段3：集成测试（预计1天）
1. 单元测试
2. 集成测试
3. 用户流程测试
4. 安全测试

#### 阶段4：上线部署（预计0.5天）
1. 数据库迁移脚本
2. 环境配置
3. 灰度发布

**总预计时间：5.5天**

### 八、风险与缓解措施

1. **风险：邮箱服务不可用**
   - 缓解：初期可简化流程，先不实现验证码功能

2. **风险：现有用户数据迁移复杂**
   - 缓解：设计时考虑向后兼容，不修改现有用户数据结构

3. **风险：安全漏洞**
   - 缓解：遵循现有系统的安全实践，进行安全测试

4. **风险：用户体验下降**
   - 缓解：保持现有微信登录流程不变，新增选项不影响原有体验