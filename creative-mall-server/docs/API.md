# 广西规划馆文创商城 - API 文档

## 接口说明

- **Base URL**: `http://localhost:3000/api`
- **认证方式**: JWT Token（在 Header 中添加 `Authorization: Bearer <token>`）
- **响应格式**:
```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

---

## 一、认证模块

### 1.1 微信登录
```
POST /auth/wx-login
```

**请求参数**:
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| code | string | 是 | 微信登录 code |

**响应示例**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "userInfo": {
      "id": 1,
      "nickname": "新用户",
      "avatar": "https://...",
      "points": 100
    }
  }
}
```

---

## 二、用户模块

### 2.1 获取用户信息
```
GET /user/profile
```
**需要认证**

### 2.2 更新用户信息
```
PUT /user/profile
```
**需要认证**
**请求参数**: nickname, avatar, gender

### 2.3 获取收货地址列表
```
GET /user/addresses
```
**需要认证**

### 2.4 新增收货地址
```
POST /user/addresses
```
**需要认证**
**请求参数**: consignee, phone, province, city, district, address, isDefault

### 2.5 更新收货地址
```
PUT /user/addresses/:id
```
**需要认证**

### 2.6 删除收货地址
```
DELETE /user/addresses/:id
```
**需要认证**

---

## 三、商品模块

### 3.1 获取分类树
```
GET /categories
```
**公开接口**

### 3.2 获取商品列表
```
GET /products
```
**公开接口**
**Query参数**: categoryId, keyword, page, pageSize, sort(sales/price_asc/price_desc/latest)

### 3.3 获取商品详情
```
GET /products/:id
```
**公开接口**

### 3.4 获取SKU列表
```
GET /products/:id/skus
```
**公开接口**

### 3.5 获取轮播图
```
GET /banners
```
**公开接口**
**Query参数**: type (1首页 2分类 3商品详情)

### 3.6 获取推荐商品
```
GET /products/recommend
```
**公开接口**
**Query参数**: limit

---

## 四、购物车模块

### 4.1 获取购物车
```
GET /cart
```
**需要认证**

### 4.2 加入购物车
```
POST /cart/items
```
**需要认证**
**请求参数**: productId, skuId, quantity

### 4.3 更新数量
```
PUT /cart/items/:id
```
**需要认证**
**请求参数**: quantity (为0时删除)

### 4.4 删除购物车项
```
DELETE /cart/items/:id
```
**需要认证**

### 4.5 切换选中状态
```
PUT /cart/items/:id/select
```
**需要认证**
**请求参数**: selected

### 4.6 全选/取消全选
```
PUT /cart/select-all
```
**需要认证**
**请求参数**: selected

### 4.7 清空已选
```
DELETE /cart/clear-selected
```
**需要认证**

---

## 五、订单模块

### 5.1 创建订单
```
POST /orders
```
**需要认证**
**请求参数**:
```json
{
  "addressId": 1,
  "items": [
    { "productId": 1, "skuId": 1, "quantity": 2 }
  ],
  "couponId": null,
  "remark": "请尽快发货"
}
```

### 5.2 获取订单列表
```
GET /orders
```
**需要认证**
**Query参数**: status, page, pageSize

### 5.3 获取订单详情
```
GET /orders/:id
```
**需要认证**

### 5.4 取消订单
```
POST /orders/:id/cancel
```
**需要认证**

### 5.5 发起支付
```
POST /orders/:id/pay
```
**需要认证**
**请求参数**: payType (1微信 2支付宝)

### 5.6 确认收货
```
POST /orders/:id/confirm
```
**需要认证**

### 5.7 申请退款
```
POST /orders/:id/refund
```
**需要认证**
**请求参数**: reason

---

## 六、订单状态码说明

| 状态码 | 说明 |
|--------|------|
| 1 | 待支付 |
| 2 | 待发货 |
| 3 | 待收货 |
| 4 | 已完成 |
| 5 | 已取消 |
| 6 | 退款中 |
| 7 | 已退款 |

---

## 七、错误码说明

| 错误码 | 说明 |
|--------|------|
| 0 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未登录或登录已过期 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 八、业务规则

1. **运费规则**: 订单金额满99元免运费，否则收取10元运费
2. **订单有效期**: 待支付订单30分钟后自动取消
3. **积分规则**: 确认收货后，每消费1元获得1积分
4. **库存扣减**: 创建订单时实时扣减库存
5. **优惠券**: 已实现，支持获取用户可用优惠券、验证优惠券、应用优惠券到订单、移除订单优惠券等功能
