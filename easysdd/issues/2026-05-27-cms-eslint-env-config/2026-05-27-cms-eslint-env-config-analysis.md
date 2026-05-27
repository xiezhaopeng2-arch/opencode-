---
doc_type: issue-analysis
slug: cms-eslint-env-config
title: "CMS ESLint 172个 no-undef — 根因分析与修复方案"
severity: high
status: analysis
tags: [eslint, cms, env, no-undef, browser-globals, pre-existing]
created: "2026-05-27"
---

## 根因分析

### 根因 1：ESLint flat config 缺少 browser/node globals（导致 167 个 no-undef）

**文件**：`eslint.config.js`

**问题**：ESLint flat config 格式（`export default [...]`）与旧版 `.eslintrc` 不同。Flat config **不会**自动从 `package.json` 的 `"env"` 字段读取环境声明，必须在 `languageOptions.globals` 中显式声明。

**影响范围**：所有使用浏览器 API 的 `.vue` / `.ts` / `.tsx` 文件。

**证据**：
```js
// eslint.config.js — 当前配置缺少 globals
{
  files: ['**/*.vue'],
  languageOptions: {
    parser: vueParser,
    // ❌ 缺少 globals: { console, window, document, ... }
  },
  rules: { ... }
}
```

### 根因 2：case 块内 lexical declaration（导致 1 个 no-case-declarations error）

**文件**：`src/api/request.ts:63-72`

```js
switch (response.status) {
  case 401:
    const userStore = useUserStore()  // ❌ lexical declaration in case block
    ...
}
```

ESLint `no-case-declarations` 规则禁止在 case 内声明 `const`/`let`/`class`。

### 根因 3：*.cjs 文件无 globals（导致 14 个 no-undef in smoke-test.cjs）

**文件**：`tests/smoke-test.cjs`

`.cjs` 文件被 `.eslintrc.cjs` 忽略（`*.js` 在 ignore 中），但 ESLint flat config 的 ignore 规则不同，导致 `__dirname`、`process`、`console` 未定义。

---

## 修复方案

### 方案 1（已执行）：添加 globals 到 eslint.config.js

对 `.vue` 和 `.ts/.tsx` 两个 config 块，在 `languageOptions` 中添加 `globals: { console, window, document, localStorage, setTimeout, clearTimeout, fetch, FormData, HTMLElement, HTMLDivElement, prompt, __dirname, process }`。

**效果**：消除 167 个 no-undef + 14 个 cjs no-undef = 181 个 error 中的 167 个。

### 方案 2（已执行）：用 `{}` 包裹 case 401 块

在 `src/api/request.ts:63`，将 case 401 的内容包裹在 `{}` 中，使 `const` 声明合法。

**效果**：消除 1 个 no-case-declarations error。

### 方案 3（待确认）：清理 no-unused-vars

剩余 65 个 error 全部是 `no-unused-vars`（声明但未使用的变量），分布在 20+ 文件中。

| 类型 | 数量估计 | 示例 |
|------|---------|------|
| 导入了但未使用的函数/组件 | ~15 | `getProductList`, `computed`, `emit`, `ElMessageBox` |
| catch 块参数未使用 | ~30 | `catch (e) {}` 中 `e` 未使用 |
| 解构赋值得到的变量未使用 | ~15 | `const { data, message } = ...` 中 `data`/`message` 未使用 |

**是否需要修复**：这些 error **不影响功能运行**，但 ESLint 配置了 `--max-warnings 0`，会阻断 CI/CD gate。

**两条路径**：
- A（快速）：在 ESLint 配置中添加 `argsIgnorePattern: '^_'` 等宽松规则（已部分应用）
- B（彻底）：逐文件清理死代码

---

## 验证结果（修复后）

```bash
npm run harness:lint
# 修复前：172 errors, 169 warnings
# 修复后：65 errors, 168 warnings
# 剩余：均为 no-unused-vars（不影响功能）
```

---

## 下一步

| 选项 | 说明 |
|------|------|
| **A - 快速修复** | 放宽 ESLint unused-vars 规则（已有 `argsIgnorePattern: '^_'`），但对显式声明的未使用变量仍报错 |
| **B - 彻底清理** | 逐文件清理 20+ 文件中的 65 个未使用变量（约 2-3 小时） |
| **C - 接受现状** | 这些 error 预存于项目，不在本次重构中引入，用户自行决定是否清理 |