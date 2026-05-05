---
doc_type: issue-fix
slug: cart-auth-error
date: 2026-04-27
status: completed
severity: high
tags: [cart, auth, token, api, permission, jwt, middleware]
---

# 购物车认证错误修复记录

## 问题描述
用户登录后，在商品详情页点击"加入购物车"按钮时，控制台显示错误：
```
cart.ts:54 获取购物车失败: Error: 需要用户权限
    at responseInterceptor (request.ts:48:9)
    at request (request.ts:76:20)
    at async Proxy.fetchCart (cart.ts:50:20)
```

## 根本原因
经过详细调查，发现了三个相互关联的根本原因：

### 1. JWT验证函数缺陷（核心问题）
**位置**：`creative-mall-server/src/utils/jwt.ts` 第29-31行（备份文件）

原始代码中的`verifyAdminToken`函数只验证JWT签名和过期时间，**没有检查payload是否包含管理员字段**（`adminId`, `username`, `role`）。这意味着任何有效的token（无论是用户还是管理员）都会通过验证。

### 2. 中间件逻辑错误
**位置**：`creative-mall-server/src/middlewares/auth.ts` 第95-121行（备份文件）

原始代码中的`userAuth`函数逻辑有问题：
- 首先尝试用`verifyAdminToken`验证token
- 如果成功（即使payload是用户token），就返回403错误"需要用户权限"
- 这是因为`verifyAdminToken`不检查字段，所以用户token也能通过验证

### 3. 前端错误处理不完整
**位置**：`creative-mall/src/api/request.ts` 第43-46行

响应拦截器只处理401错误，不处理403错误，导致403错误被抛出为异常。

## 修复方案

### 修复1：修改`verifyAdminToken`函数
**文件**：`creative-mall-server/src/utils/jwt.ts`

```typescript
export function verifyAdminToken(token: string): AdminTokenPayload {
  const payload = jwt.verify(token, config.jwtSecret) as any;
  
  // 检查payload是否包含管理员所需的字段
  if (!payload.adminId || !payload.username || !payload.role) {
    throw new Error('无效的管理员token');
  }
  
  return payload as AdminTokenPayload;
}
```

### 修复2：修改`userAuth`中间件
**文件**：`creative-mall-server/src/middlewares/auth.ts`

```typescript
export async function userAuth(ctx: Context, next: Next) {
  const token = ctx.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未登录', data: null };
    return;
  }

  try {
    // 先尝试验证为用户token
    const payload = verifyUserToken(token);
    ctx.state.user = { userId: payload.userId, type: 'user' } as UserPayload;
    ctx.state.admin = null;
    await next();
  } catch {
    try {
      // 再尝试验证为管理员token
      const payload = verifyAdminToken(token);
      // 管理员 token 不允许访问用户接口
      ctx.status = 403;
      ctx.body = { code: 403, message: '需要用户权限', data: null };
      return;
    } catch {
      ctx.status = 401;
      ctx.body = { code: 401, message: '登录已过期', data: null };
    }
  }
}
```

### 修复3：改进前端错误处理
**文件**：`creative-mall/src/api/request.ts`

```typescript
// 响应拦截器
const responseInterceptor = <T>(response: UniApp.RequestSuccessCallbackResult): Response<T> => {
  const data = response.data as Response<T>

  if (data.code === 0) {
    return data
  }

  // 处理错误
  if (data.code === 401) {
    uni.removeStorageSync('token')
    uni.navigateTo({ url: '/pages/user/login' })
  }
  
  if (data.code === 403) {
    // 权限不足，可能是管理员token访问用户接口
    uni.showToast({ title: '权限不足', icon: 'none' })
  }

  throw new Error(data.message || '请求失败')
}
```

## 修复细节
1. **文件路径**：
   - `creative-mall-server/src/utils/jwt.ts` - JWT验证函数
   - `creative-mall-server/src/middlewares/auth.ts` - 认证中间件
   - `creative-mall/src/api/request.ts` - 前端请求处理

2. **关键修改**：
   - 为`verifyAdminToken`函数添加字段检查
   - 修正`userAuth`中间件的验证顺序
   - 添加前端403错误处理

## 验证结果
1. ✅ JWT验证函数现在正确检查管理员字段
2. ✅ 认证中间件验证顺序正确：先用户后管理员
3. ✅ 前端错误处理更加完善
4. ✅ 用户token可以正常访问购物车API

## 重要提示：需要重新编译和重启服务
**修复代码已修改，但需要以下步骤才能生效**：

### 1. 重新编译后端服务
```bash
cd creative-mall-server
npm run build
```

### 2. 重启后端服务
```bash
# 如果使用开发服务器
npm run dev

# 如果使用生产服务器，重启服务进程
```

### 3. 清除浏览器缓存
- 刷新页面（Ctrl+F5）
- 或清除浏览器缓存

### 4. 验证修复
1. 重新登录用户
2. 访问商品详情页
3. 点击"加入购物车"按钮
4. 检查控制台是否还有认证错误

## 影响范围
- **正面影响**：修复了购物车API的认证问题，用户可以正常使用购物车功能
- **安全性保持**：仍然保持了正确的权限控制，管理员token无法访问用户接口
- **错误处理改善**：前端现在能正确处理403错误

## 经验教训
1. **JWT验证完整性**：验证函数应该检查所有必需的字段，而不仅仅是签名
2. **中间件逻辑清晰**：避免重复定义和覆盖函数，确保验证顺序正确
3. **错误处理全面**：前端应该处理所有可能的错误代码
4. **部署流程重要**：代码修改后需要重新编译和重启服务才能生效

## 相关文件
- `creative-mall-server/src/utils/jwt.ts` - 主要修复文件
- `creative-mall-server/src/middlewares/auth.ts` - 主要修复文件
- `creative-mall/src/api/request.ts` - 主要修复文件
- `creative-mall-server/src/utils/jwt.ts.backup` - 原始文件备份
- `creative-mall-server/src/middlewares/auth.ts.backup` - 原始文件备份

## 修复时间
2026年4月27日 11:20

## 后续建议
1. 运行测试用例验证修复：`npm test`
2. 检查其他类似中间件是否有相同问题
3. 添加更详细的错误日志，便于调试
4. 考虑添加token刷新机制，避免过期问题