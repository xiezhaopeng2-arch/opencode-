# JWT/Token 约定文档

## 概述

本项目使用 JWT (JSON Web Token) 进行身份认证和鉴权，支持两种身份类型：
- **用户 (User)**: 微信小程序前台用户
- **管理员 (Admin)**: CMS 管理后台用户

## Token 结构

### 用户 Token Payload

```typescript
interface UserTokenPayload {
  userId: number;      // 用户 ID
}
```

### 管理员 Token Payload

```typescript
interface AdminTokenPayload {
  adminId: number;     // 管理员 ID
  username: string;   // 用户名
  role: string;       // 角色: admin/superadmin
}
```

## 区分机制

通过 JWT payload 中的字段识别身份类型：
- 包含 `userId` → 用户身份
- 包含 `adminId` → 管理员身份

> **重要**: 两种 token 使用相同的 JWT secret 签名，但通过不同的 payload 字段区分。

## 有效期

- 默认过期时间: `7d` (7天)
- 可通过环境变量 `JWT_EXPIRES_IN` 配置

## 使用位置

### 后端中间件

| 中间件 | 用途 |
|-------|------|
| `userAuth` | 仅验证用户 token |
| `adminAuth` | 仅验证管理员 token |
| `auth` | 统一验证（自动识别身份）|

### API 路由前缀

| 类型 | 前缀 | 鉴权方式 |
|-----|------|----------|
| 微信登录 | `/api/auth/*` | 无需鉴权 |
| 用户接口 | `/api/user/*`, `/api/addresses/*` | userAuth |
| 管理员接口 | `/api/admin/*`, `/api/admin/...` | adminAuth |

## 前端存储

### 微信小程序 (creative-mall)

```typescript
// 存储 token
uni.setStorageSync('token', token)

// 获取 token
uni.getStorageSync('token')

// 删除 token
uni.removeStorageSync('token')
```

### CMS 管理后台 (creative-mall-cms)

```typescript
// 存储 token
localStorage.setItem('token', token)

// 获取 token
localStorage.getItem('token')

// 删除 token
localStorage.removeItem('token')
```

## 请求头格式

所有需要鉴权的请求必须在 HTTP 头中携带 token：

```
Authorization: Bearer <token>
```

## 响应码约定

| 响应码 | 含义 | 处理方式 |
|--------|------|----------|
| 0 | 成功 | 返回 data |
| 401 | 未登录/登录过期 | 清除 token，跳转登录页 |
| 403 | 无权限 | 显示无权限提示 |
| 500 | 服务器错误 | 显示错误信息 |

## 安全性注意事项

1. **禁止在真实链路使用 mock token**
   - 微信登录必须调用真实的 `jscode2session` 接口
   - 生产环境必须配置有效的 `WECHAT_APPID` 和 `WECHAT_SECRET`

2. **Token 存储**
   - 小程序端使用 `uni.setStorageSync` 同步存储
   - CMS 端使用 `localStorage`
   - **不要在代码中硬编码 token**

3. **敏感信息**
   - JWT payload 中不包含敏感信息（仅含 ID）
   - 实际用户信息通过 `/api/user/profile` 获取

## 环境变量

```
# JWT 配置
JWT_SECRET="your-secret-key-change-in-production"
JWT_EXPIRES_IN="7d"

# 微信小程序配置
WECHAT_APPID="your-wechat-appid"
WECHAT_SECRET="your-wechat-secret"
```

## 相关文件

- 后端: `src/utils/jwt.ts`
- 后端: `src/middlewares/auth.ts`
- 后端: `src/services/authService.ts`
- 前台: `src/api/request.ts`
- CMS: `src/api/request.ts`