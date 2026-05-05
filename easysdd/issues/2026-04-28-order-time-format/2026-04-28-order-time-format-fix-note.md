---
doc_type: issue-fix
title: 修复订单列表时间显示格式
date: 2026-04-28
author: AI助手
status: completed
issue_id: 2026-04-28-order-time-format
tags: [time-format, date, display, order-list, ui]
related_files: [creative-mall-cms/src/views/order/list.vue]
---

# 修复记录：订单列表时间显示格式化

## 问题描述
订单列表中的"下单时间"列显示ISO格式时间字符串（如"2026-04-28T01:27:53.139Z"），而不是用户友好的格式。

## 根本原因
`list.vue` 中的时间列直接显示原始 `createdAt` 字段，未进行格式化。后端返回的 `createdAt` 是ISO 8601格式字符串。

## 修复方案
使用 `dayjs` 库格式化日期时间，显示为 "YYYY-MM-DD HH:mm:ss" 格式。

## 具体修改
**文件：`creative-mall-cms/src/views/order/list.vue`**

### 修改1：导入dayjs
```javascript
import dayjs from 'dayjs'
```

### 修改2：修改时间列模板
**之前**：
```html
<el-table-column prop="createdAt" label="下单时间" width="180" />
```

**之后**：
```html
<el-table-column prop="createdAt" label="下单时间" width="180">
  <template #default="{ row }">
    {{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
  </template>
</el-table-column>
```

## 修复效果
- **之前**：显示 `2026-04-28T01:27:53.139Z`
- **之后**：显示 `2026-04-28 09:27:53`（假设时区已正确处理）

## 验证步骤
1. 重新编译并运行前端服务
2. 访问订单列表页面
3. 检查"下单时间"列
4. 确认显示格式为 "YYYY-MM-DD HH:mm:ss"

## 技术细节
- 使用 `dayjs` 库进行日期格式化（项目已有依赖）
- 格式：`YYYY-MM-DD HH:mm:ss`（24小时制）
- 时区：使用浏览器本地时区

## 影响范围
- **直接影响**：仅 `list.vue` 组件
- **功能影响**：仅改变日期显示格式，不影响数据逻辑
- **依赖影响**：无新增依赖（dayjs已存在）

## 经验教训
1. **日期格式化重要性**：后端返回的原始日期格式通常不适合直接显示给用户
2. **UI/UX考虑**：用户友好的日期格式能提高可读性
3. **一致性**：项目中所有日期显示应使用统一格式

## 后续建议
1. 检查项目中其他日期显示是否需要格式化
2. 考虑创建日期格式化工具函数
3. 统一项目中的日期显示格式

## 关联信息
- **问题类型**：UI显示格式问题
- **修复类型**：前端显示优化
- **风险等级**：低（仅修改显示格式）
- **测试建议**：访问订单列表验证日期格式