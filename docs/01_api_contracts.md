# API 契约文档

## 模块索引

- [认证模块 Auth](#认证模块-auth)
- [用户模块 User](#用户模块-user)
- [商品模块 Product](#商品模块-product)
- [分类模块 Category](#分类模块-category)
- [购物车模块 Cart](#购物车模块-cart)
- [订单模块 Order](#订单模块-order)
- [优惠券模块 Coupon](#优惠券模块-coupon)
- [积分模块 Points](#积分模块-points)
- [评论模块 Review](#评论模块-review)
- [轮播图模块 Banner](#轮播图模块-banner)
- [管理员模块 Admin](#管理员模块-admin)

---

## 认证模块 Auth

### POST /api/auth/wx-login
微信登录

**路由**: `src/routes/auth.ts:7`
**控制器**: `src/controllers/authController.ts:10`

**请求参数**
```json
{
  "code": "string"  // 微信登录凭证
}
```

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "userInfo": {
      "id": 1,
      "nickname": "新用户",
      "avatar": null,
      "points": 0
    }
  }
}
```

---

## 用户模块 User

### GET /api/user/profile
获取用户信息

**路由**: `src/routes/user.ts:11`
**控制器**: `src/controllers/userController.ts:13`

**请求头**: `Authorization: Bearer <token>`

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 1,
    "openid": "oXXXX",
    "phone": "138****8888",
    "nickname": "用户昵称",
    "avatar": "/uploads/avatars/xxx.jpg",
    "gender": 1,
    "birthday": "2000-01-01T00:00:00.000Z",
    "email": "user@example.com",
    "points": 1000,
    "balance": "0.00"
  }
}
```

### PUT /api/user/profile
更新用户信息

**路由**: `src/routes/user.ts:14`
**控制器**: `src/controllers/userController.ts:45`

**请求头**: `Authorization: Bearer <token>`

**请求参数**
```json
{
  "nickname": "string?",
  "avatar": "string?",
  "gender": "number?",
  "birthday": "string? (ISO date)",
  "email": "string?"
}
```

**响应示例**: 同 GET /api/user/profile

### GET /api/user/addresses
获取地址列表

**路由**: `src/routes/user.ts:17`
**控制器**: `src/controllers/userController.ts:80`

**请求头**: `Authorization: Bearer <token>`

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": [
    {
      "id": 1,
      "consignee": "张三",
      "phone": "138****8888",
      "province": "广西",
      "city": "南宁",
      "district": "青秀区",
      "address": "详细地址...",
      "isDefault": true
    }
  ]
}
```

### POST /api/user/addresses
新增地址

**路由**: `src/routes/user.ts:20`
**控制器**: `src/controllers/userController.ts:106`

**请求头**: `Authorization: Bearer <token>`

**请求参数**
```json
{
  "consignee": "string (必填)",
  "phone": "string (必填)",
  "province": "string (必填)",
  "city": "string (必填)",
  "district": "string (必填)",
  "address": "string (必填)",
  "isDefault": "boolean?"
}
```

### PUT /api/user/addresses/:id
更新地址

**路由**: `src/routes/user.ts:23`
**控制器**: `src/controllers/userController.ts:138`

### DELETE /api/user/addresses/:id
删除地址

**路由**: `src/routes/user.ts:26`
**控制器**: `src/controllers/userController.ts:181`

### POST /api/user/avatar
上传头像

**路由**: `src/routes/user.ts:29`
**控制器**: `src/controllers/userController.ts:202`

**请求**: `multipart/form-data`
**字段**: `avatar` (图片文件, 最大2MB)

**响应示例**
```json
{
  "code": 0,
  "message": "头像上传成功",
  "data": {
    "avatarUrl": "/uploads/avatars/avatar_1_1234567890.jpg"
  }
}
```

### GET /api/user/profile/completeness
获取资料完整性

**路由**: `src/routes/user.ts:32`
**控制器**: `src/controllers/userController.ts:266`

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "completeness": 60,
    "missingFields": ["手机号", "生日", "邮箱"],
    "suggestions": ["请完善手机号信息", "请完善生日信息", "请完善邮箱信息"]
  }
}
```

---

## 商品模块 Product

### GET /api/products
商品列表

**路由**: `src/routes/product.ts:10`
**控制器**: `src/controllers/productController.ts:6`

**查询参数**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| categoryId | integer | - | 分类ID |
| keyword | string | - | 搜索关键词 |
| page | integer | 1 | 页码 |
| pageSize | integer | 20 | 每页数量 |
| sort | string | - | 排序: sales/price_asc/price_desc/latest |

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "商品名称",
        "subtitle": "副标题",
        "price": "99.00",
        "salePrice": "79.00",
        "image": "https://...",
        "sales": 100
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

### GET /api/products/:id
商品详情

**路由**: `src/routes/product.ts:13`
**控制器**: `src/controllers/productController.ts:25`

**路径参数**: `id` - 商品ID

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 1,
    "name": "商品名称",
    "subtitle": "副标题",
    "price": "99.00",
    "salePrice": "79.00",
    "stock": 100,
    "sales": 100,
    "images": ["https://...", "https://..."],
    "content": "商品详情HTML",
    "tags": "标签1,标签2",
    "categoryId": 1,
    "categoryName": "分类名称",
    "skus": [
      {
        "id": 1,
        "name": "红色/M",
        "price": "89.00",
        "stock": 50,
        "attributes": {"颜色": "红色", "尺码": "M"}
      }
    ],
    "specs": [
      {"name": "颜色", "values": ["红色", "蓝色"]},
      {"name": "尺码", "values": ["M", "L", "XL"]}
    ]
  }
}
```

### GET /api/products/:id/skus
SKU列表

**路由**: `src/routes/product.ts:16`
**控制器**: `src/controllers/productController.ts:42`

### GET /api/products/recommend
推荐商品

**路由**: `src/routes/product.ts:7`
**控制器**: `src/controllers/productController.ts:59`

**查询参数**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| limit | integer | 10 | 返回数量 |

### GET /api/products/search
商品搜索

**路由**: `src/routes/product.ts:19`
**控制器**: `src/controllers/productController.ts:71`

---

## 分类模块 Category

### GET /api/categories
分类列表

**路由**: `src/routes/category.ts`

---

## 购物车模块 Cart

### GET /api/cart
获取购物车

**路由**: `src/routes/cart.ts:7`
**控制器**: `src/controllers/cartController.ts:6`

**响应示例**
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 1,
        "productId": 1,
        "skuId": null,
        "productName": "商品名称",
        "skuName": null,
        "image": "https://...",
        "price": "79.00",
        "stock": 100,
        "quantity": 2,
        "selected": true
      }
    ],
    "totalAmount": "158.00",
    "totalCount": 2,
    "selectedCount": 2,
    "selectedAmount": "158.00"
  }
}
```

### POST /api/cart/items
添加购物车

**路由**: `src/routes/cart.ts:8`
**控制器**: `src/controllers/cartController.ts:16`

**请求参数**
```json
{
  "productId": "integer (必填)",
  "skuId": "integer?",
  "quantity": "integer (必填)"
}
```

### PUT /api/cart/items/:id
更新购物车商品数量

**路由**: `src/routes/cart.ts:9`
**控制器**: `src/controllers/cartController.ts:28`

### DELETE /api/cart/items/:id
删除购物车商品

**路由**: `src/routes/cart.ts:10`
**控制器**: `src/controllers/cartController.ts:41`

### PUT /api/cart/items/:id/select
切换选中状态

**路由**: `src/routes/cart.ts:11`
**控制器**: `src/controllers/cartController.ts:53`

### PUT /api/cart/select-all
全选/取消全选

**路由**: `src/routes/cart.ts:12`
**控制器**: `src/controllers/cartController.ts:66`

### DELETE /api/cart/clear-selected
清空已选商品

**路由**: `src/routes/cart.ts:13`
**控制器**: `src/controllers/cartController.ts:78`

---

## 订单模块 Order

### POST /api/orders
创建订单

**路由**: `src/routes/order.ts:7`
**控制器**: `src/controllers/orderController.ts:6`

**请求参数**
```json
{
  "addressId": "integer (必填)",
  "items": [
    {
      "productId": "integer (必填)",
      "skuId": "integer?",
      "quantity": "integer (必填)"
    }
  ],
  "couponId": "integer?",
  "remark": "string?"
}
```

**响应示例**
```json
{
  "code": 0,
  "message": "订单创建成功",
  "data": {
    "orderId": 1,
    "orderNo": "ORD20260424123456789",
    "payAmount": "79.00",
    "expireTime": "2026-04-24T12:00:00.000Z"
  }
}
```

### GET /api/orders
订单列表

**路由**: `src/routes/order.ts:8`
**控制器**: `src/controllers/orderController.ts:22`

**查询参数**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| status | integer | - | 订单状态 |
| page | integer | 1 | 页码 |
| pageSize | integer | 20 | 每页数量 |

### GET /api/orders/:id
订单详情

**路由**: `src/routes/order.ts:9`
**控制器**: `src/controllers/orderController.ts:37`

### POST /api/orders/:id/cancel
取消订单

**路由**: `src/routes/order.ts:10`
**控制器**: `src/controllers/orderController.ts:48`

### POST /api/orders/:id/pay
支付订单

**路由**: `src/routes/order.ts:11`
**控制器**: `src/controllers/orderController.ts:59`

### POST /api/orders/:id/confirm
确认收货

**路由**: `src/routes/order.ts:12`
**控制器**: `src/controllers/orderController.ts:71`

### POST /api/orders/:id/refund
申请退款

**路由**: `src/routes/order.ts:13`
**控制器**: `src/controllers/orderController.ts:82`

---

## 优惠券模块 Coupon

### GET /api/coupons/user/:userId/available
获取用户可用优惠券

**路由**: `src/routes/coupon.ts:22`

### POST /api/coupons/validate
验证优惠券是否可用

**路由**: `src/routes/coupon.ts:29`

### POST /api/coupons/orders/:orderId/coupons/:couponId
应用优惠券到订单

**路由**: `src/routes/coupon.ts:36`

### DELETE /api/coupons/orders/:orderId/coupons/:couponId
移除已应用的优惠券

**路由**: `src/routes/coupon.ts:43`

### GET /api/coupons/admin/coupons
获取优惠券列表（管理后台）

**路由**: `src/routes/coupon.ts:51`

### POST /api/coupons/admin/coupons
创建优惠券

**路由**: `src/routes/coupon.ts:58`

### PUT /api/coupons/admin/coupons/:id
更新优惠券

**路由**: `src/routes/coupon.ts:65`

### DELETE /api/coupons/admin/coupons/:id
删除优惠券

**路由**: `src/routes/coupon.ts:72`

---

## 积分模块 Points

### GET /api/points/balance
获取积分余额

**路由**: `src/routes/points.ts:11`
**控制器**: `src/controllers/pointController.ts`

### GET /api/points/records
积分记录

**路由**: `src/routes/points.ts:14`

### GET /api/points/exchange
可兑换优惠券列表

**路由**: `src/routes/pointsExchange.ts:15`

### POST /api/points/exchange
积分兑换优惠券

**路由**: `src/routes/pointsExchange.ts:18`

### GET /api/points/exchange/records
兑换记录

**路由**: `src/routes/pointsExchange.ts:21`

---

## 评论模块 Review

### POST /api/reviews
提交评论

**路由**: `src/routes/review.ts:8`
**控制器**: `src/controllers/reviewController.ts:29`

**请求参数**
```json
{
  "productId": "integer (必填)",
  "orderId": "integer?",
  "rating": "integer (必填, 1-5)",
  "content": "string? (最多500字)",
  "isAnonymous": "boolean?",
  "images": "string[]? (最多3张)"
}
```

### GET /api/products/:productId/reviews
获取商品评论列表

**路由**: `src/routes/review.ts:15`

### GET /api/users/:userId/reviews
获取用户评论列表

**路由**: `src/routes/review.ts:16`

### GET /api/reviews/:id
获取评论详情

**路由**: `src/routes/review.ts:17`

### DELETE /api/reviews/:id
删除评论

**路由**: `src/routes/review.ts:9`

### POST /api/upload/review-images
上传评论图片

**路由**: `src/routes/review.ts:12`

---

## 轮播图模块 Banner

### GET /api/banners
轮播图列表

**路由**: `src/routes/banner.ts`

---

## 管理员模块 Admin

### GET /api/admin/products
管理商品列表

**路由**: `src/routes/adminProducts.ts:11`

### POST /api/admin/products
创建商品

**路由**: `src/routes/adminProducts.ts:14`

### PUT /api/admin/products/:id
更新商品

**路由**: `src/routes/adminProducts.ts:17`

### DELETE /api/admin/products/:id
删除商品

**路由**: `src/routes/adminProducts.ts:20`

### PUT /api/admin/products/:id/status
更新商品状态

**路由**: `src/routes/adminProducts.ts:23`

### GET /api/admin/orders
管理订单列表

**路由**: `src/routes/adminOrders.ts:20`

### GET /api/admin/orders/:id
订单详情

**路由**: `src/routes/adminOrders.ts:23`

### POST /api/admin/orders/:id/ship
发货

**路由**: `src/routes/adminOrders.ts:11`

### POST /api/admin/orders/:id/cancel
取消订单（管理员）

**路由**: `src/routes/adminOrders.ts:14`

### POST /api/admin/orders/:id/refund
审核退款

**路由**: `src/routes/adminOrders.ts:17`

### GET /api/admin/users
用户列表

**路由**: `src/routes/adminUsers.ts:11`

### GET /api/admin/users/:id
用户详情

**路由**: `src/routes/adminUsers.ts:14`

### GET /api/admin/reviews
评论列表

**路由**: `src/routes/adminReviews.ts:11`

### GET /api/admin/reviews/:id
评论详情

**路由**: `src/routes/adminReviews.ts:14`

### PUT /api/admin/reviews/:id/status
更新评论状态

**路由**: `src/routes/adminReviews.ts:17`

### DELETE /api/admin/reviews/:id
删除评论

**路由**: `src/routes/adminReviews.ts:20`

### POST /api/admin/reviews/batch-delete
批量删除评论

**路由**: `src/routes/adminReviews.ts:23`

### GET /api/admin/points
积分记录

**路由**: `src/routes/adminPoints.ts`

### POST /api/admin/points
手动发放积分

**路由**: `src/routes/adminPoints.ts`

---

## 签名漂移清单

### 1. 前端调用了不存在的API

| 文件位置 | 问题 | 修复建议 |
|---------|------|---------|
| `creative-mall/src/api/order.ts:56` | `getAddresses` 调用 `/api/addresses`，实际应为 `/api/user/addresses` | 修正前端API路径 |

### 2. couponController返回格式不一致

| 文件位置 | 问题 | 修复建议 |
|---------|------|---------|
| `src/controllers/couponController.ts:154-159` | `validateCoupon` 返回 `{ success, valid, discountAmount }` 而非统一格式 | 统一使用 `success/fail` 工具函数 |

### 3. 缺失的OpenAPI文档

以下API已在代码中实现但未录入 `docs/openapi.yaml`:
- `POST /api/auth/wx-login`
- `GET /api/products/recommend`
- `GET /api/products/:id/skus`
- `POST /api/user/avatar`
- `GET /api/user/profile/completeness`
- `PUT /api/cart/items/:id/select`
- `PUT /api/cart/select-all`
- `DELETE /api/cart/clear-selected`
- `POST /api/coupons/*` (全部优惠券相关接口)
- `GET /api/points/exchange`
- `POST /api/points/exchange`
- `GET /api/points/exchange/records`
- `/api/marketing/*` (营销模块全部接口)
- `/api/orderStateMachine/*` (订单状态机接口)