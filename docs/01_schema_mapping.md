# Prisma Schema 与 API 字段映射

## 模型映射总览

| Prisma Model | 主要 API 关联 |
|--------------|--------------|
| User | /api/user/*, /api/admin/users/* |
| UserAddress | /api/user/addresses/* |
| Product | /api/products/*, /api/admin/products/* |
| ProductSku | /api/products/:id/skus |
| ProductImage | 嵌套在 Product 详情中 |
| Category | /api/categories |
| Cart | /api/cart/* |
| Order | /api/orders/*, /api/admin/orders/* |
| OrderItem | 嵌套在 Order 中 |
| Coupon | /api/coupons/* |
| UserCoupon | /api/coupons/* |
| PointsRecord | /api/points/records |
| PointsExchangeRecord | /api/points/exchange/records |
| Review | /api/reviews/*, /api/products/:productId/reviews |
| Banner | /api/banners |
| Setting | /api/settings/* |
| SearchHistory | /api/search-history |
| Payment | 支付流程内部使用 |
| Promotion | /api/marketing/promotions/* |

---

## 枚举值说明

### Order.status (订单状态)

| 值 | 状态文本 | 说明 |
|----|---------|------|
| 1 | 待支付 | 订单创建，等待用户支付 |
| 2 | 待发货 | 已支付，等待商家发货 |
| 3 | 待收货 | 已发货，等待用户确认收货 |
| 4 | 已完成 | 用户确认收货或自动确认 |
| 5 | 已取消 | 订单取消（用户主动取消/超时取消/管理员取消）|
| 6 | 退款中 | 用户申请退款，等待审核 |
| 7 | 已退款 | 退款完成 |

### PaymentStatus (支付状态)

| 值 | 说明 |
|----|------|
| PENDING | 待支付 |
| PROCESSING | 支付中 |
| SUCCESS | 支付成功 |
| FAILED | 支付失败 |
| EXPIRED | 已过期 |
| REFUNDED | 已退款 |

### OrderStatusEvent (订单状态事件)

| 事件 | 说明 | 触发操作 |
|------|------|---------|
| PAY | 支付 | 用户完成支付 |
| SHIP | 发货 | 管理员发货 |
| RECEIVE | 确认收货 | 用户确认收货 |
| CANCEL | 取消 | 用户/管理员取消 |
| TIMEOUT | 超时 | 订单支付超时 |
| APPLY_REFUND | 申请退款 | 用户申请退款 |
| APPROVE_REFUND | 批准退款 | 管理员批准 |
| REJECT_REFUND | 拒绝退款 | 管理员拒绝 |

### Product.status (商品状态)

| 值 | 说明 |
|----|------|
| 1 | 上架（正常销售）|
| 2 | 下架 |

### User.gender (性别)

| 值 | 说明 |
|----|------|
| 0 | 未设置 |
| 1 | 男 |
| 2 | 女 |

### Review.status (评论状态)

| 值 | 说明 |
|----|------|
| 0 | 待审核 |
| 1 | 审核通过（显示）|
| 2 | 审核拒绝（隐藏）|

### Banner.type (轮播图类型)

| 值 | 说明 |
|----|------|
| 1 | 商品详情页 |
| 2 | 分类页 |
| 3 | 外部链接 |

### Banner.linkType (链接类型)

| 值 | 说明 |
|----|------|
| 1 | 商品 |
| 2 | 分类 |
| 3 | 外部URL |

### Coupon.status (优惠券状态)

| 值 | 说明 |
|----|------|
| active | 有效 |
| inactive | 无效/禁用 |

### UserCoupon.status (用户优惠券状态)

| 值 | 说明 |
|----|------|
| unused | 未使用 |
| used | 已使用 |
| expired | 已过期 |

### Coupon.discountType (优惠券折扣类型)

| 值 | 说明 |
|----|------|
| fixed | 固定金额（满minAmount减discountValue）|
| percentage | 百分比（满minAmount享discountValue%折扣）|

---

## 字段映射详情

### User 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 用户ID |
| openid | String? | openid | 微信openid |
| unionid | String? | unionid | 微信unionid |
| phone | String? | phone | 手机号 |
| nickname | String? | nickname | 昵称 |
| avatar | String? | avatar | 头像URL |
| gender | Int | gender | 性别 0/1/2 |
| points | Int | points | 积分余额 |
| balance | Float | balance | 余额 |
| status | Int | status | 账号状态 |
| birthday | DateTime? | birthday | 生日 |
| email | String? | email | 邮箱 |
| createdAt | DateTime | createdAt | 注册时间 |

### Product 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 商品ID |
| categoryId | Int | categoryId | 分类ID |
| name | String | name | 商品名称 |
| subtitle | String? | subtitle | 副标题 |
| price | Float | price | 原价（字符串）|
| salePrice | Float | salePrice | 售价（字符串）|
| stock | Int | stock | 库存 |
| sales | Int | sales | 销量 |
| images | String | images | 图片JSON数组（API返回解析后的数组）|
| content | String? | content | 商品详情HTML |
| tags | String? | tags | 标签 |
| status | Int | status | 上架状态 |
| averageRating | Float | averageRating | 平均评分 |
| goodRate | Float | goodRate | 好评率 |
| reviewCount | Int | reviewCount | 评论数 |

### ProductSku 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | SKU ID |
| productId | Int | productId | 所属商品ID |
| name | String | name | SKU规格名称 |
| price | Float | price | SKU价格（字符串）|
| stock | Int | stock | SKU库存 |
| skuCode | String? | skuCode | SKU编码 |
| image | String? | image | SKU图片 |
| attributes | String? | attributes | 规格属性JSON（如:{"颜色":"红","尺码":"M"}）|

### Order 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 订单ID |
| orderNo | String | orderNo | 订单编号 |
| userId | Int | userId | 用户ID |
| status | Int | status | 订单状态 |
| totalAmount | Float | totalAmount | 商品总价（字符串）|
| freightAmount | Float | freightAmount | 运费（字符串）|
| discountAmount | Float | discountAmount | 优惠金额（字符串）|
| payAmount | Float | payAmount | 应付金额（字符串）|
| originalAmount | Float | originalAmount | 原始金额 |
| finalAmount | Float | finalAmount | 最终金额 |
| couponId | Int? | couponId | 优惠券ID |
| payTime | DateTime? | payTime | 支付时间 |
| payType | Int? | payType | 支付方式 |
| shippingTime | DateTime? | shippingTime | 发货时间 |
| receiveTime | DateTime? | receiveTime | 收货时间 |
| receiver | String | receiver | 收货人 |
| phone | String | phone | 联系电话 |
| province | String | province | 省 |
| city | String | city | 市 |
| district | String | district | 区 |
| address | String | address | 详细地址 |
| remark | String? | remark | 订单备注 |
| createdAt | DateTime | createdAt | 创建时间 |
| expireTime | DateTime? | expireTime | 过期时间 |
| timeoutAt | DateTime? | timeoutAt | 超时时间点 |
| timeoutStatus | String? | timeoutStatus | 超时状态 |

### OrderItem 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 订单项ID |
| orderId | Int | orderId | 订单ID |
| productId | Int | productId | 商品ID |
| skuId | Int? | skuId | SKU ID |
| productName | String | productName | 商品名称 |
| skuName | String? | skuName | SKU规格名 |
| image | String | image | 商品图片 |
| price | Float | price | 单价（字符串）|
| quantity | Int | quantity | 数量 |
| totalPrice | Float | totalPrice | 小计（字符串）|

### Coupon 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 优惠券ID |
| code | String | code | 优惠券码 |
| name | String | name | 优惠券名称 |
| discountType | String | discountType | 折扣类型 |
| discountValue | Float | discountValue | 折扣值 |
| minAmount | Float | minAmount | 最低消费金额 |
| startTime | DateTime | startTime | 开始时间 |
| endTime | DateTime | endTime | 结束时间 |
| usageLimit | Int | usageLimit | 使用次数限制 |
| usedCount | Int | usedCount | 已使用次数 |
| status | String | status | 状态 |
| pointsRequired | Int | pointsRequired | 所需积分 |
| isExchangeable | Boolean | isExchangeable | 是否可积分兑换 |

### UserCoupon 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 用户优惠券ID |
| userId | Int | userId | 用户ID |
| couponId | Int | couponId | 优惠券ID |
| status | String | status | 状态 unused/used/expired |
| acquiredTime | DateTime | acquiredTime | 领取时间 |
| usedTime | DateTime? | usedTime | 使用时间 |
| orderId | Int? | orderId | 关联订单ID |

### Review 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 评论ID |
| productId | Int | productId | 商品ID |
| userId | Int | userId | 用户ID |
| orderId | Int? | orderId | 订单ID |
| rating | Int | rating | 评分 1-5 |
| content | String? | content | 评论内容 |
| isAnonymous | Boolean | isAnonymous | 是否匿名 |
| status | Int | status | 审核状态 |
| createdAt | DateTime | createdAt | 发布时间 |

### Cart 模型

| Prisma Field | Type | API Field | 说明 |
|-------------|------|-----------|------|
| id | Int | id | 购物车项ID |
| userId | Int | userId | 用户ID |
| productId | Int | productId | 商品ID |
| skuId | Int? | skuId | SKU ID |
| quantity | Int | quantity | 数量 |
| selected | Boolean | selected | 是否选中 |

---

## API 响应数据结构

### 分页响应结构
```typescript
{
  list: T[],
  pagination: {
    page: number,
    pageSize: number,
    total: number,
    totalPages: number
  }
}
```

### 订单列表项结构
```typescript
{
  id: number,
  orderNo: string,
  status: number,
  statusText: string,
  totalAmount: string,
  freightAmount: string,
  discountAmount: string,
  payAmount: string,
  items: OrderItem[],
  itemCount: number,
  createdAt: string,
  expireTime: string | null
}
```

### 商品列表项结构
```typescript
{
  id: number,
  name: string,
  subtitle: string | null,
  price: string,
  salePrice: string,
  image: string | null,
  sales: number
}
```

### 购物车结构
```typescript
{
  items: CartItem[],
  totalAmount: string,
  totalCount: number,
  selectedCount: number,
  selectedAmount: string
}
```

### 购物车项结构
```typescript
{
  id: number,
  productId: number,
  skuId: number | null,
  productName: string,
  skuName: string | null,
  image: string,
  price: string,
  stock: number,
  quantity: number,
  selected: boolean
}
```