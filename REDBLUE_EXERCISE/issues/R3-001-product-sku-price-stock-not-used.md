# R3-001 商品详情页SKU选择后未使用选中SKU的价格和库存

## 问题描述
用户在商品详情页选择SKU规格后，页面显示的价格和库存仍然是主商品的价格和库存，而不是选中SKU的价格和库存。导致用户看不到自己选择的规格对应的实际价格和库存。

## 复现步骤
1. 打开商品详情页（一个有SKU规格的商品）
2. 点击"选择"规格按钮
3. 在SKU选择器中选择一个非默认的SKU规格
4. 观察页面显示的价格和库存

## 证据
**文件位置**: `creative-mall/src/pages/product/detail.vue`

**问题代码**:
- 第13行显示价格：`{{ product.salePrice }}` - 使用的是主商品价格
- 第27行显示库存：`库存 {{ product.stock }}` - 使用的是主商品库存
- 虽然`onSkuConfirm`函数（第299-319行）会更新`selectedSku`，但模板没有使用`selectedSku.price`和`selectedSku.stock`

```vue
<!-- 当前代码（第13行）- 使用主商品价格 -->
<text class="sale-price">¥{{ product.salePrice }}</text>

<!-- 当前代码（第27行）- 使用主商品库存 -->
<text>库存 {{ product.stock }}</text>
```

**期望行为**: 选择SKU后，应显示选中SKU的`selectedSku.price`和`selectedSku.stock`

## 问题级别
Critical

## 建议分配
Agent-Blue-1（4小时修复）

## 修复建议
1. 修改模板，当选中SKU时显示选中SKU的价格
2. 修改模板，当选中SKU时显示选中SKU的库存
3. 确保加入购物车时使用选中SKU的ID和价格
