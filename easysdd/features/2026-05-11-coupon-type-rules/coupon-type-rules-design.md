---
doc_type: feature-design
slug: coupon-type-rules
feature_id: coupon-type-rules
status: draft
created: 2026-05-11
---

# 优惠券类型动态表单 - 方案设计

## 需求摘要

CMS 后台创建/编辑优惠券时，商家选择不同的优惠类型后，表单应自动显示对应的优惠规则字段，避免显示不相关的字段造成困惑。

**当前问题**：
1. 编辑表单存在 bug：部分字段绑定了 `createFormData` 而非 `editFormData`
2. 所有优惠类型显示相同的字段，不够直观
3. 缺少更多优惠类型（如无门槛券、运费券等）

## 设计方案

### 1. 优惠类型定义

| 类型值 | 中文名称 | 显示字段 | 说明 |
|-------|---------|---------|------|
| `fixed` | 满减券 | 优惠值(减多少元) + 最低消费金额 | 满X元减Y元 |
| `percentage` | 折扣券 | 优惠值(几折) + 最低消费金额 | 打X折 |
| `no_threshold` | 无门槛券 | 优惠值(减多少元) | 无门槛直接减 |
| `shipping` | 运费券 | 减免运费上限 | 运费不超过此金额可减免 |

### 2. 表单字段动态显示规则

```javascript
// 字段显示规则配置
const fieldRules = {
  fixed: {
    discountValue: { label: '优惠金额', placeholder: '如 20', unit: '元', tip: '满足条件后可减免的金额' },
    minAmount: { show: true, label: '最低消费金额', tip: '用户订单金额需达到此数值才可使用' },
  },
  percentage: {
    discountValue: { label: '折扣力度', placeholder: '如 8.5', unit: '折', tip: '0-10之间的数字，如8.5表示85折' },
    minAmount: { show: true, label: '最低消费金额', tip: '用户订单金额需达到此数值才可使用' },
  },
  no_threshold: {
    discountValue: { label: '优惠金额', placeholder: '如 10', unit: '元', tip: '无门槛直接减免的金额' },
    minAmount: { show: false },
  },
  shipping: {
    discountValue: { show: false },
    minAmount: { show: false },
    shippingLimit: { show: true, label: '减免运费上限', tip: '运费不超过此金额时可全额减免' },
  },
}
```

### 3. 表单结构（创建/编辑共用）

```
优惠券名称          [输入框]
优惠类型            [下拉选择: 满减券/折扣券/无门槛券/运费券]
--- 根据类型动态显示 ---
优惠金额/折扣力度   [输入框 + 单位]  (运费券不显示)
最低消费金额        [输入框]         (无门槛券、运费券不显示)
减免运费上限        [输入框]         (仅运费券显示)
--- 公共字段 ---
使用限制            [输入框]
开始时间            [日期选择器]
结束时间            [日期选择器]
状态                [开关]
--- 积分兑换设置 ---
是否可兑换          [开关]
兑换所需积分        [输入框]         (可兑换时显示)
兑换数量限制        [输入框]         (可兑换时显示)
```

### 4. 修复现有 Bug

编辑表单中以下字段错误绑定了 `createFormData`：
- 第 106 行：`v-model="createFormData.discountType"` → 应改为 `editFormData.discountType`
- 第 117-118 行：`v-model="createFormData.discountValue"` → 应改为 `editFormData.discountValue`
- 第 128-129 行：`v-model="createFormData.minAmount"` → 应改为 `editFormData.minAmount`

### 5. 后端兼容性

后端 `Coupon` 模型已支持 `discountType` 字段（String 类型），当前存储 `fixed` 和 `percentage`。新增 `no_threshold` 和 `shipping` 类型无需修改数据库结构。

后端验证逻辑需要更新：
- `no_threshold` 类型：`minAmount` 应为 0 或忽略
- `shipping` 类型：`discountValue` 可为 0 或忽略

## 验收标准

1. [ ] 选择「满减券」时显示：优惠金额(元) + 最低消费金额
2. [ ] 选择「折扣券」时显示：折扣力度(折) + 最低消费金额
3. [ ] 选择「无门槛券」时显示：优惠金额(元)，不显示最低消费金额
4. [ ] 选择「运费券」时不显示优惠值和最低消费金额字段
5. [ ] 切换优惠类型时，已填写的无关字段自动清空
6. [ ] 编辑优惠券时，表单正确显示该券类型的对应字段
7. [ ] 编辑表单所有字段正确绑定 `editFormData`（修复现有 bug）
8. [ ] 表单提示文字清晰说明每个字段的含义
9. [ ] 提交数据格式正确，后端能正常保存

## 推进步骤

1. 修复 `coupon.vue` 编辑表单的绑定 bug
2. 添加新的优惠类型选项（无门槛券、运费券）
3. 实现字段动态显示逻辑（computed properties + v-if）
4. 添加字段切换时的清空逻辑
5. 优化表单提示文字和单位显示
6. 测试创建和编辑功能
