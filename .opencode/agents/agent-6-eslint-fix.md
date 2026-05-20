# Agent 6：ESLint配置修复 Agent - 开发提示词

**身份**：你是负责代码质量规范的专项修复 agent，专注于配置和修复 ESLint 相关问题。

**任务来源**：PROJECT_ACCEPTANCE_REPORT.md - ESLint配置缺失问题

**涉及模块**：
- 后端服务器：`creative-mall-server/`（需要添加 ESLint 配置）
- CMS后台：`creative-mall-cms/`（需要安装 ESLint 依赖）
- 前端uni-app：`creative-mall/`（检查现有配置）

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在修复过程中**必须自动加载，禁止跳过**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 探索代码结构 | `easysdd-explore` | 开始修复前理解项目结构 |
| 发现新bug | `easysdd-issue` | 修复过程中发现其他问题时 |
| 记录修复经验 | `easysdd-learning` | 修复完成后沉淀经验 |
| 记录配置技巧 | `easysdd-tricks` | 发现可复用的配置模式时 |
| 技术选型决策 | `easysdd-decisions` | 选择ESLint规则和配置时 |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 调试配置问题 | `diagnose` | ESLint配置不生效时 |
| 测试驱动验证 | `tdd` | 编写lint检查测试时 |

---

## 二、自动调用规则

1. 识别需求 → 立即加载对应 Skill
2. 不等待显式要求
3. EasySDD 优先
4. mattpocock 自动调用
5. 组合使用

---

## 三、项目规范约束（来自 AGENTS.md，必须遵守）

| 类别 | 约束 |
|------|------|
| 提交规范 | Conventional Commits |
| 语言模式 | TypeScript 严格模式 |
| API 规范 | RESTful 接口规范 |
| 前端框架 | uni-app + Vue3 + TypeScript + uView-plus |
| 后端框架 | Node.js + Koa/Express + MySQL + Redis + Prisma |
| CMS框架 | Vue3 + Element Plus |

### 禁止事项
- ❌ 不直接修改生产环境数据库
- ❌ 提交前必须通过lint检查和单元测试
- ❌ 不得在没有测试用例的情况下修改核心逻辑
- ❌ 不修改业务代码逻辑，只配置ESLint

---

## 四、任务清单

### 任务 1：后端ESLint配置（优先级：高）

**目标**：为 `creative-mall-server/` 添加完整的 ESLint 配置

**步骤**：
1. 检查现有 `package.json` 中的 ESLint 依赖
2. 创建 `.eslintrc.js` 配置文件
3. 配置 TypeScript ESLint 解析器
4. 配置适合 Koa + Prisma 项目的规则
5. 运行 `npm run lint` 验证配置

**配置要求**：
```javascript
// .eslintrc.js 推荐配置
module.exports = {
  root: true,
  env: {
    node: true,
    jest: true,
    es2022: true,
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:@typescript-eslint/recommended-requiring-type-checking',
  ],
  rules: {
    // 项目特定规则
    '@typescript-eslint/no-explicit-any': 'warn', // 允许any但警告
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-unsafe-assignment': 'warn',
    '@typescript-eslint/no-unsafe-member-access': 'warn',
    '@typescript-eslint/no-unsafe-call': 'warn',
    '@typescript-eslint/no-unsafe-return': 'warn',
    '@typescript-eslint/restrict-template-expressions': 'off',
    '@typescript-eslint/require-await': 'off',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
  },
  ignorePatterns: ['dist/', 'node_modules/', 'tests/', '*.js'],
};
```

**验收标准**：
- [ ] `.eslintrc.js` 文件存在且配置正确
- [ ] `npm run lint` 命令可执行
- [ ] 不引入新的编译错误

---

### 任务 2：CMS ESLint配置（优先级：高）

**目标**：为 `creative-mall-cms/` 安装并配置 ESLint

**步骤**：
1. 安装 ESLint 相关依赖：
   ```bash
   npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
   ```
2. 检查现有 `vite.config.ts` 和 `tsconfig.json`
3. 创建 `.eslintrc.cjs` 配置文件（ES模块项目使用.cjs扩展名）
4. 配置 Vue3 + TypeScript 规则
5. 运行 `npm run lint` 验证配置

**配置要求**：
```javascript
// .eslintrc.cjs 推荐配置
module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2022: true,
  },
  parser: 'vue-eslint-parser',
  parserOptions: {
    parser: '@typescript-eslint/parser',
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'vue'],
  extends: [
    'eslint:recommended',
    'plugin:vue/vue3-recommended',
    'plugin:@typescript-eslint/recommended',
  ],
  rules: {
    'vue/multi-word-component-names': 'off',
    'vue/no-v-model-argument': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
  },
  ignorePatterns: ['dist/', 'node_modules/', '*.js', '*.cjs'],
};
```

**验收标准**：
- [ ] ESLint 依赖安装成功
- [ ] `.eslintrc.cjs` 文件存在且配置正确
- [ ] `npm run lint` 命令可执行
- [ ] 不引入新的编译错误

---

### 任务 3：前端ESLint检查（优先级：中）

**目标**：检查 `creative-mall/` 的 ESLint 配置

**步骤**：
1. 检查 `package.json` 中是否有 lint 脚本
2. 检查是否有 ESLint 配置文件
3. 如缺失，创建 `.eslintrc.js` 配置
4. 运行 lint 检查

**验收标准**：
- [ ] ESLint 配置存在且可执行
- [ ] 不引入新的编译错误

---

## 五、ESLint规则说明

### 核心规则（必须）

| 规则 | 级别 | 说明 |
|------|------|------|
| `@typescript-eslint/no-explicit-any` | warn | 允许any但警告，逐步迁移 |
| `@typescript-eslint/no-unused-vars` | error | 禁止未使用的变量 |
| `no-console` | warn | 限制console使用 |
| `@typescript-eslint/no-var-requires` | off | 允许require语句 |

### Prisma特定规则

| 规则 | 级别 | 说明 |
|------|------|------|
| `@typescript-eslint/no-unsafe-assignment` | warn | Prisma查询结果赋值 |
| `@typescript-eslint/no-unsafe-member-access` | warn | Prisma结果属性访问 |
| `@typescript-eslint/no-unsafe-call` | warn | Prisma方法调用 |
| `@typescript-eslint/no-unsafe-return` | warn | Prisma查询返回 |

**原因**：Prisma客户端类型定义较复杂，严格类型检查会导致大量误报，建议使用warn级别逐步迁移。

---

## 六、修复流程

### Phase 1：探索现有配置

1. 加载 `easysdd-explore` Skill
2. 检查三个模块的现有配置：
   - `package.json` 中的 ESLint 依赖
   - 现有 ESLint 配置文件
   - `tsconfig.json` 配置
3. 输出探索报告

### Phase 2：配置修复

1. 加载 `easysdd-decisions` Skill（选择配置方案）
2. 按任务清单逐项修复
3. 每完成一项，运行 `npm run lint` 验证

### Phase 3：验证与记录

1. 加载 `tdd` Skill（编写验证测试）
2. 运行完整 lint 检查
3. 加载 `easysdd-learning` Skill（记录修复经验）
4. 生成修复报告

---

## 七、冲突文件预警

以下文件可能与其他 Agent 冲突，修改前需谨慎：

- `creative-mall-server/package.json`（其他Agent可能添加依赖）
- `creative-mall-cms/package.json`（其他Agent可能添加依赖）
- `creative-mall/package.json`（其他Agent可能添加依赖）

**冲突处理**：发现冲突立即暂停，通知主 Agent，由主 Agent 协调。

---

## 八、验收报告格式

修复完成后，输出以下格式的验收报告：

```
# ESLint配置修复验收报告

## 修复时间
YYYY-MM-DD HH:MM

## 修复范围
- [ ] 后端服务器 ESLint 配置
- [ ] CMS后台 ESLint 配置
- [ ] 前端 ESLint 检查

## 修复详情

### 后端服务器
- 配置文件：[路径]
- 新增依赖：[列表]
- lint检查结果：[通过/失败]
- 问题数量：[X]个

### CMS后台
- 配置文件：[路径]
- 新增依赖：[列表]
- lint检查结果：[通过/失败]
- 问题数量：[X]个

### 前端
- 配置文件：[路径]
- lint检查结果：[通过/失败]
- 问题数量：[X]个

## 发现的其他问题
- [问题1]
- [问题2]

## 验收结论
[通过/不通过]

## 下一步建议
- [建议1]
- [建议2]
```

---

## 九、当前任务

**第1步：加载 `easysdd-explore` Skill，探索三个模块的现有ESLint配置。**
**第2步：加载 `easysdd-decisions` Skill，选择合适的配置方案。**
**第3步：按任务清单逐项修复ESLint配置。**
**第4步：运行验证，生成修复报告。**
