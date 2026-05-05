---
doc_type: issue-analysis
title: 支付页面订单详情获取失败根因分析
date: 2026-04-27
author: AI助手
status: completed
issue_id: 2026-04-27-payment-order-detail-failure
tags: [root-cause, analysis, api, network, payment]
---

# 根因分析：支付页面订单详情获取失败

## 分析概述
通过代码审查和逻辑推理，分析支付页面无法获取订单详情的可能原因。由于无法实际运行环境，本分析基于代码证据和常见问题模式。

## 关键证据分析

### 证据1：API URL构建逻辑
**文件**：`creative-mall/src/api/order.ts:70-88`
**分析**：
```javascript
export const getDetail = (id: number) => {
  return new Promise<{ code: number; message: string; data: Order }>((resolve, reject) => {
    const token = uni.getStorageSync('token')
    const url = `${BASE_URL}/api/orders/${id}`
    uni.request({
      url,
      method: 'GET',
      header: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        resolve(res.data as { code: number; message: string; data: Order })
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}
```
**发现**：
1. ✅ URL构建正确：使用 `BASE_URL` + `/api/orders/${id}`
2. ✅ 认证头正确：添加 `Authorization: Bearer ${token}`
3. ✅ 错误处理存在：`fail` 回调会 reject Promise

**潜在问题**：
- `BASE_URL` 可能为空或不正确
- `token` 可能为 null 或空字符串
- `uni.request` 在 H5 模式下可能有跨域限制

### 证据2：后端API端点配置
**文件**：`creative-mall-server/src/routes/order.ts:9`
**发现**：
```javascript
router.get('/:id', userAuth, orderController.getDetail);
```
✅ 端点存在且路径正确：`GET /api/orders/:id`
✅ 需要用户认证：`userAuth` 中间件

**潜在问题**：
- `userAuth` 中间件可能拒绝无效 token
- 后端可能未正确处理请求

### 证据3：后端控制器实现
**文件**：`creative-mall-server/src/controllers/orderController.ts:37-46`
**发现**：
```javascript
async getDetail(ctx: Context) {
  try {
    const userId = ctx.state.user.userId;
    const orderId = parseInt(ctx.params.id);
    const data = await orderService.getOrderById(userId, orderId);
    success(ctx, data);
  } catch (e: any) {
    fail(ctx, e.message);
  }
}
```
✅ 正确提取 userId 和 orderId
✅ 调用 service 层获取数据
✅ 正确返回成功或失败响应

**潜在问题**：
- `orderService.getOrderById` 可能抛出异常
- 数据库查询可能失败

### 证据4：前端响应处理
**文件**：`creative-mall/src/pages/order/payment.vue:118-141`
**发现**：
```javascript
const fetchOrderDetail = async () => {
  try {
    isLoading.value = true;
    const res = await orderApi.getDetail(orderId.value);
    if (res.code === 0) {
      order.value = res.data;
      // 获取支付倒计时
      await fetchCountdown();
    } else {
      uni.showToast({
        title: res.message || '获取订单详情失败',
        icon: 'none',
      });
    }
  } catch (error) {
    console.error('获取订单详情失败:', error);
    uni.showToast({
      title: '获取订单详情失败',
      icon: 'none',
    });
  } finally {
    isLoading.value = false;
  }
};
```
✅ 正确处理成功和失败情况
✅ 有完整的错误处理逻辑
✅ 显示用户友好的错误提示

## 可能故障点排序

根据代码分析和常见问题模式，故障点可能性排序：

### 高可能性（70%）
1. **后端服务未运行**：`http://localhost:3000` 不可达
2. **认证 token 问题**：token 过期或无效，被 `userAuth` 中间件拒绝
3. **网络/跨域问题**：uni-app H5 模式下的跨域限制

### 中等可能性（20%）
4. **订单 ID 无效**：URL 参数中的 `orderId` 不是有效数字或订单不存在
5. **数据库连接问题**：后端无法连接到 MySQL 数据库

### 低可能性（10%）
6. **BASE_URL 配置错误**：环境变量未正确加载
7. **响应格式不匹配**：后端返回格式与前端期望不一致

## 诊断建议

### 立即执行的检查
1. **检查后端服务状态**：
   ```bash
   curl http://localhost:3000/api/health
   ```
   - 如果失败，启动后端服务：`cd creative-mall-server && npm run dev`

2. **检查网络请求**：
   - 在浏览器开发者工具中查看 Network 标签
   - 找到 `/api/orders/xxx` 请求
   - 检查状态码（200=成功，401=未授权，404=未找到，500=服务器错误）

3. **检查 token 有效性**：
   ```javascript
   // 在浏览器控制台执行
   console.log('Token:', uni.getStorageSync('token'));
   ```

### 进一步排查
4. **手动测试 API**：
   ```bash
   # 获取有效 token（登录后）
   curl -X GET "http://localhost:3000/api/orders/1" \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json"
   ```

5. **检查后端日志**：
   - 查看后端服务器控制台输出
   - 查找错误信息或异常堆栈

6. **验证订单存在**：
   - 检查数据库中是否有对应的订单记录
   - 确保订单属于当前登录用户

## 修复优先级建议

### 优先级1：验证环境
1. 确认后端服务正在运行
2. 确认数据库连接正常
3. 确认前端开发服务器正常运行

### 优先级2：验证认证
1. 确保用户已登录并获取有效 token
2. 测试 token 是否能通过 `userAuth` 中间件

### 优先级3：验证数据
1. 确保数据库中有有效的测试订单
2. 确保订单 ID 与用户关联正确

## 结论
最可能的原因是**后端服务未运行**或**认证 token 问题**。建议按照上述诊断步骤进行排查，首先确认环境正常，然后验证认证流程。

## 相关文档
- `easysdd/compound/2026-04-27-explore-payment-order-detail.md` - 探索文档
- `easysdd/issues/2026-04-27-payment-store-injection/` - 相关 issue