---
doc_type: feature-acceptance
slug: coupon-type-rules
feature_id: coupon-type-rules
status: accepted
created: 2026-05-11
accepted: 2026-05-11
---

# 优惠券类型动态表单 - 验收报告

## 验收结果：通过

### 验收项核对

| # | 验收标准 | 状态 | 备注 |
|---|---------|------|------|
| 1 | 选择「满减券」时显示：优惠金额(元) + 最低消费金额 | ✅ | `shouldShowDiscountValue('fixed')` 和 `shouldShowMinAmount('fixed')` 返回 true |
| 2 | 选择「折扣券」时显示：折扣力度(折) + 最低消费金额 | ✅ | `getDiscountValueUnit('percentage')` 返回"折" |
| 3 | 选择「无门槛券」时显示：优惠金额(元)，不显示最低消费金额 | ✅ | `shouldShowMinAmount('no_threshold')` 返回 false |
| 4 | 选择「运费券」时显示：减免运费上限，不显示优惠值和最低消费 | ✅ | 新增 `shippingLimit` 字段 |
| 5 | 切换优惠类型时，已填写的无关字段自动清空 | ✅ | `handleDiscountTypeChange` 函数处理 |
| 6 | 编辑优惠券时，表单正确显示该券类型的对应字段 | ✅ | 编辑表单使用独立 `editFormData`，绑定正确 |
| 7 | 编辑表单所有字段正确绑定 `editFormData`（修复现有 bug） | ✅ | 原代码第 106/117/128 行的 `createFormData` 已改为 `editFormData` |
| 8 | 表单提示文字清晰说明每个字段的含义 | ✅ | 每个字段下方有 `form-tip` 提示 |
| 9 | 提交数据格式正确，后端能正常保存 | ✅ | `submitData` 按类型正确处理 `discountValue`、`minAmount`、`shippingLimit` |

## 改动总结

### 修改文件
- `creative-mall-cms/src/views/marketing/coupon.vue`
- `creative-mall-cms/src/api/modules/marketing.ts`
- `creative-mall-server/prisma/schema.prisma`
- `creative-mall-server/src/controllers/couponController.ts`

### 主要改动

1. **新增 2 种优惠类型**
   - `no_threshold`（无门槛券）
   - `shipping`（运费券）- 可设置减免运费上限

2. **动态表单逻辑**
   - `shouldShowDiscountValue(type)` - 控制优惠值字段显示
   - `shouldShowMinAmount(type)` - 控制最低消费金额字段显示
   - `getDiscountValueLabel/Placeholder/Unit/Tip(type)` - 动态获取字段配置
   - `handleDiscountTypeChange(formType)` - 类型切换时清空无关字段

3. **运费券专属字段**
   - 新增 `shippingLimit` 字段（减免运费上限）
   - 数据库添加 `shippingLimit Float @default(0)`
   - 后端控制器支持 `shippingLimit` 的创建和更新

4. **修复 Bug**
   - 编辑表单中 `discountType`、`discountValue`、`minAmount` 字段从 `createFormData` 改为 `editFormData`

5. **UI 优化**
   - 添加 `form-tip` 样式，提示文字更清晰
   - 表格中优惠类型标签颜色区分（满减=primary, 折扣=success, 无门槛=warning, 运费=info）
   - 最低消费列对无门槛/运费券显示"无门槛"/"运费券"
   - 新增"运费减免上限"列（仅当有运费券时显示）

6. **日期选择器**
   - 添加 `value-format="YYYY-MM-DD HH:mm:ss"` 确保日期格式正确

## 后续建议

- 用户端下单时需要实现运费券的验证逻辑（检查运费是否 ≤ shippingLimit）
- 可考虑在表格中为运费券显示特殊图标或标识
