# 广西规划馆文创商城 — 问题追踪表

**创建日期**: 2026-05-13  
**项目版本**: opencode开发6  

---

## 问题清单

| 编号 | 严重程度 | 模块 | 问题描述 | 代码位置 | 建议修复方案 |
|------|---------|------|---------|---------|-------------|
| ISSUE-001 | 🔴 高 | 安全/CORS | CORS 全开放，`cors()` 无参数配置，允许任意来源跨域请求 | `creative-mall-server/src/app.ts:20` | 配置白名单: `cors({ origin: ['https://mall.gxplg.cn'], credentials: true })` |
| ISSUE-002 | 🔴 高 | 代码规范/ESLint | ESLint 检查 465 errors + 1077 warnings，涉及未使用变量、var 声明、any 类型等 | `creative-mall-server/src/` 多处 | 分批修复：优先 src/ 生产代码的 error 级别问题 |
| ISSUE-003 | 🟡 中 | 安全/JWT | JWT secret 有弱默认值 `'default-secret-change-me'`，未强制要求配置 | `creative-mall-server/src/config/index.ts:10` | 无 .env 时 `throw new Error('JWT_SECRET is required')` |
| ISSUE-004 | 🟡 中 | 测试 | 9/14 测试套件因 mock 数据类型不完整无法编译运行 | `tests/pointService.test.ts`, `tests/orderService.test.ts` 等 9 个文件 | 补全 mock 数据的必填字段或使用 `Partial<PrismaModel>` |
| ISSUE-005 | 🟡 中 | 构建 | server `build` 脚本 `tsc \|\| exit 0` 掩盖编译错误 | `creative-mall-server/package.json` | 改为 `"build": "tsc"` |
| ISSUE-006 | 🟢 低 | 构建/兼容 | rollup 原生模块跨平台不兼容（Windows ↔ Linux） | `creative-mall-cms/`, `creative-mall/` | 在 optionalDependencies 中声明平台绑定 |
| ISSUE-007 | 🟢 低 | 性能 | CMS 构建产物 index.js 1.17MB，超过 500KB 警告阈值 | `creative-mall-cms/dist/` | 使用 dynamic import 进行代码分割 |
| ISSUE-008 | 🟢 低 | 安全/内容 | keywordFilter 敏感词列表为空数组，无实际过滤效果 | `creative-mall-server/src/middlewares/keywordFilter.ts:4` | 填入敏感词库或接入第三方词库服务 |

---

## 按严重程度统计

| 严重程度 | 数量 | 编号 |
|---------|------|------|
| 🔴 高 | 2 | ISSUE-001, ISSUE-002 |
| 🟡 中 | 3 | ISSUE-003, ISSUE-004, ISSUE-005 |
| 🟢 低 | 3 | ISSUE-006, ISSUE-007, ISSUE-008 |

---

## 按模块统计

| 模块 | 数量 | 编号 |
|------|------|------|
| 安全 | 3 | ISSUE-001, ISSUE-003, ISSUE-008 |
| 代码规范 | 1 | ISSUE-002 |
| 测试 | 1 | ISSUE-004 |
| 构建 | 3 | ISSUE-005, ISSUE-006, ISSUE-007 |

---

## 修复优先级建议

### 上线前必须修复
1. ISSUE-001 (CORS)
2. ISSUE-002 (ESLint errors)

### 首个迭代周期内修复
3. ISSUE-003 (JWT 默认值)
4. ISSUE-005 (build 脚本)
5. ISSUE-004 (测试套件)

### 后续迭代
6. ISSUE-006 (rollup 兼容)
7. ISSUE-007 (chunk 大小)
8. ISSUE-008 (敏感词库)
