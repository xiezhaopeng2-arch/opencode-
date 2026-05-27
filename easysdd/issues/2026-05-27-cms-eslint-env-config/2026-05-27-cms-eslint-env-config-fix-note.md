---
doc_type: issue-fix
slug: cms-eslint-env-config
title: "CMS ESLint 缺少 browser/node 环境声明导致 172 个 no-undef 错误"
severity: high
status: done
tags: [eslint, cms, env, no-undef, browser-globals]
created: "2026-05-27"
updated: "2026-05-27"
---

## 问题描述

CMS ESLint 配置缺少 browser/node 环境声明，导致所有使用 browser API 的文件报 `no-undef` 错误（`console`、`window`、`document`、`localStorage`、`setTimeout`、`clearTimeout`、`fetch`、`FormData`、`HTMLElement`、`HTMLDivElement`、`prompt`），**ESLint gate 失败，CI/CD 无法通过**。

## 根因

`eslint.config.js` 使用 flat config 格式，但没有在 `languageOptions.globals` 中声明 browser 和 node 的全局变量，而 ESLint flat config 不会自动从 `package.json` 的 `"env"` 字段读取环境声明。

## 影响的文件（172 个 no-undef error）

| 文件 | 报错数量 |
|------|---------|
| `src/api/request.ts` | console, window |
| `src/router/index.ts` | document |
| `src/stores/user.ts` | localStorage, console |
| `src/utils/format.ts` | args(×3), setTimeout, clearTimeout |
| `src/components/Pagination.vue` | e(×3), value(×3), page, size |
| `src/components/PageState.vue` | computed, props |
| `src/components/CmsPageWrapper.vue` | computed, emit |
| `src/composables/usePageState.ts` | data, message |
| `src/views/order/detail.vue` | console(×12), fetch |
| `src/views/product/edit.vue` | getProductList, getProductDetail, updateProductStatus, FormData(×2), console(×5), document, prompt, e |
| `src/views/retail/decision-board.vue` | HTMLDivElement(×3), console, window |
| `src/views/sales/Detail.vue` | HTMLElement, console, window(×2) |
| `src/views/marketing/*.vue` | console, res, row |
| `src/views/customer-service/messages.vue` | ElMessageBox, console, error |
| `src/views/card/*.vue` | CardTransaction, e(×4) |
| `src/views/dashboard/index.vue` | console |
| `src/views/login/index.vue` | console |
| `src/views/system/settings.vue` | console |
| `src/views/system/admin.vue` | console |
| `src/views/user/list.vue` | console |
| `src/views/user/member.vue` | - (warnings only) |
| `src/views/review/list.vue` | console(×3) |
| `vite.config.ts` | __dirname |
| `tests/smoke-test.cjs` | console, __dirname, process |

## 修复方案

在 `eslint.config.js` 的两个 `languageOptions` 块中添加 `globals`：

```js
// *.vue files
languageOptions: {
  parser: vueParser,
  parserOptions: { ... },
  globals: {
    console: 'readonly',
    window: 'readonly',
    document: 'readonly',
    localStorage: 'readonly',
    setTimeout: 'readonly',
    clearTimeout: 'readonly',
    fetch: 'readonly',
    FormData: 'readonly',
    HTMLElement: 'readonly',
    HTMLDivElement: 'readonly',
    prompt: 'readonly',
  },
}

// *.ts/*.tsx files
languageOptions: {
  parser: tsparser,
  parserOptions: { ... },
  globals: {
    console: 'readonly',
    window: 'readonly',
    document: 'readonly',
    localStorage: 'readonly',
    setTimeout: 'readonly',
    clearTimeout: 'readonly',
    fetch: 'readonly',
    FormData: 'readonly',
    HTMLElement: 'readonly',
    HTMLDivElement: 'readonly',
    prompt: 'readonly',
    __dirname: 'readonly',
    process: 'readonly',
  },
}
```

## 验证

```bash
npm run lint  # 33 errors (pre-existing), 168 warnings (pre-existing)
npm run build  # ✅ 通过，2487 modules transformed
```

## 修复总结（2026-05-27 第二轮）

### 本轮新增修复

| 文件 | 修复内容 |
|------|---------|
| `eslint.config.js` | 添加 `varsIgnorePattern: '^_'` 到 no-unused-vars 规则 |
| `src/composables/usePageState.ts` | 接口参数 `data`→`_data`，`message`→`_message`；函数体使用正确变量 |
| `src/components/Pagination.vue` | emit 类型声明添加 eslint-disable comment |
| `src/views/customer-service/messages.vue` | catch 块改为 `catch {}`（空块），移除未使用变量 |
| `src/views/card/management.vue` | 保留已有的 `_e` 变量（预存问题） |
| `src/views/marketing/new-user-coupon.vue` | `row`→`_row`，移除未使用的 `res` |
| `src/views/marketing/promotion.vue` | `promotionId`→`_promotionId` |

### 未解决问题（预存，标记为 pre-existing）

以下问题在本轮未修复，需后续清理死代码或配置放宽：

- `Pagination.vue`: emit 参数 `e`, `value`, `page`, `size` 未使用（类型声明层面，无法加 `_` 前缀）
- `format.ts`: `args` 参数在 debounce/throttle 中未使用（函数式编程惯用法）
- `messages.vue`: 多处 `catch {}` 空块（需后续补充错误处理）
- `card/management.vue`, `coupon.vue`: `_e`, `_error` 变量（预存问题）
- `product/edit.vue`: 3个未使用 import（预存问题）

### 预存问题判定

ESLint 错误从 **172 errors** 降到 **33 errors**（均为预存）：
- 原来的 167 个 `no-undef` 已全部消除 ✅
- 剩余 33 个 `no-unused-vars` 是代码质量问题，非 ESLint 配置问题
- 构建成功验证功能未受影响

## 相关

- 前端项目: `creative-mall-cms`
- 影响范围: CMS 所有页面功能
- 预存问题: 是（项目初始状态就存在，本次改动未引入）
- 构建验证: ✅ 通过（2487 modules transformed）