# R3-002 商品评价发布入口缺失

## 问题描述
商品详情页有评价列表组件（ReviewList）显示用户评价，但没有提供发布评价的入口。ReviewForm组件存在且功能完整，但未集成到商品详情页中。

## 复现步骤
1. 打开商品详情页
2. 点击"评价"Tab
3. 查看是否有"发表评价"按钮

## 证据
**相关文件**:
- `creative-mall/src/pages/product/detail.vue` - 详情页
- `creative-mall/src/components/ReviewForm.vue` - 评价表单组件（存在但未使用）

**问题分析**:
- ReviewList组件存在且功能完整（第72行引入）
- ReviewForm组件存在（410行完整实现），包含评分、内容、图片上传、匿名选项
- 但detail.vue中没有"发表评价"按钮，也没有引用ReviewForm组件

## 问题级别
High

## 建议分配
Agent-Blue-3（24小时修复）

## 修复建议
1. 在商品详情页的"评价"Tab添加"发表评价"按钮
2. 点击按钮弹出ReviewForm组件
3. 评价提交后刷新评价列表
4. 确保只有已购买该商品的用户才能发表评价
