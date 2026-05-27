# Harness — 广西规划馆文创商城 AI 开发约束框架

> 版本: 1.0.0 | 创建: 2026-05-26 | 状态: active
>
> 核心原则: **能用代码强制的，就不要写成"请记得"。**
> 每次 AI 犯错，不是修完就过，而是工程化一个护栏，让同类错误不再发生。

---

## 六层架构

### ① 指令层 (Instruction Layer)

**规则文件链**（AI 启动时强制加载，按优先级排列）:

| 优先级 | 文件 | 性质 |
|--------|------|------|
| P0 | `.harness/HARNESS.md` | 宪法级约束，不可覆盖 |
| P1 | `CLAUDE.md` | 会话级行为规范 |
| P2 | `AGENTS.md` | 项目规范 + 技能路由表 |

**强制规则**:
- 所有命令执行前必须检查环境（触发 init.sh 或等效检查）
- 数据库操作前必须确认连接的是开发库，非生产库
- 禁止在 AGENTS.md/CLAUDE.md 中写"请记得"——改为可执行的 lint 规则 / test case / bash check

### ② 上下文层 (Context Layer)

**信息筛选规则**:
- 单次上下文不超过当前模型限制的 80%（留 20% 给工具调用结果）
- 优先加载与本任务直接相关的文件，禁止无差别扫全项目
- EasySDD features/issues 目录是本层核心索引——新任务先查 features/ 是否有已有 spec

**跨会话记忆**:
- `.harness/progress.md` 记录每次会话的关键决策和阻塞项
- 新会话启动时，AI 必须先读 progress.md 了解上次状态

### ③ 工具层 (Tool Layer)

**危险操作黑名单**（AI 禁止执行）:
- `rm -rf /` 及任何递归删除根目录的命令
- `DROP DATABASE` / `DROP TABLE` 无确认
- `git push --force` 到 main/master
- `chmod 777` 任何文件
- 直接修改 `.env` 中的生产环境数据库连接串

**强制使用的安全封装**:
- 文件读写 → 优先用 read_file / write_file（内建工具），非 cat / echo
- 代码搜索 → 优先用 search_files（rg 封装），非 grep -r
- 文件编辑 → 优先用 patch（精准替换），非 sed -i

### ④ 边界层 (Boundary Layer)

**环境检查**（每次会话启动时）:
```bash
bash .harness/init.sh
```
检查项: Node >= 18, Docker running, 端口占用, .env 存在, 依赖已安装

**操作边界**:
- 仅操作本仓库目录，禁止访问 /etc、/root、~/.ssh 等系统目录
- 禁止安装全局 npm 包（`npm i -g`）
- Docker 容器仅允许 docker-compose 管理，禁止手动 `docker run`

### ⑤ 反馈层 (Feedback Layer)

**质量门禁链**（PR / 功能完成前强制通过，按顺序）:

```
代码编写 → lint(零错误) → 类型检查 → 测试(全绿) → 构建成功 → self_evaluate(>=0.70)
    ↑                                                                              |
    └──────────────── 任一失败即阻断，修复后重新跑全链 ─────────────────────────────┘
```

**具体门禁**:

| 门禁 | 命令/工具 | 阈值 | 阻断级别 |
|------|----------|------|---------|
| ESLint | `npm run lint` | 0 errors, 0 warnings | HARD |
| TypeScript | `tsc --noEmit` | 0 errors | HARD |
| Jest 测试 | `npm test` | 全部通过 | HARD |
| 构建 | `npm run build` | 退出码 0 | HARD |
| 自评 | `self_evaluate` | >= 0.70 PASS | SOFT |
| 回归 | `harness_regress run` | 无回归 | SOFT |

**护栏进化机制**:
- 每次 bug 修复后，问自己: "能否加一个 lint 规则 / test case / bash check 让这个 bug 不会再出现?"
- 每次 AI 犯错后，在 `.harness/progress.md` 记录根因 + 护栏措施

### ⑥ 治理层 (Governance Layer)

**任务追踪**:
- `.harness/TASKS.yaml` 是所有任务的唯一真源
- 任务状态: `planned → in_progress → review → done | blocked | cancelled`
- Agent 切换 / 会话中断时，TASKS.yaml 是恢复依据

**审计日志**:
- 每次生产相关操作（数据库迁移、部署、支付配置变更）记录到 `.harness/audit.log`
- 格式: `[时间] [操作者] [操作] [结果] [回滚方案]`

**成本跟踪**:
- 重大功能开发后记录: 模型调用次数、token 消耗、耗时
- 存入 `.harness/cost-tracker.yaml`

**人工升级**:
- 以下情况 AI 必须停止并要求人工介入:
  - 数据库 schema 变更（Prisma migrate）
  - 支付相关代码上线
  - 生产环境配置文件修改
  - 第三方 API key 变更
  - 连续 3 次 self_evaluate < 0.50

---

## AI 行为契约

本文件是项目 AI 开发的最高约束。AI 在每次操作前必须自检:

1. [ ] 当前操作是否属于危险操作黑名单？→ 拒绝执行
2. [ ] 当前操作是否有可执行的护栏（lint/test/bash）而非"请记得"？→ 优先选择可执行护栏
3. [ ] 修改是否会影响其他模块？→ 跑全量回归
4. [ ] 是否需要人工确认？→ 触发人工升级

---

## 与 Hermes 内置 Harness 工具的对接

| 方法论层级 | Hermes 工具 | 用途 |
|-----------|------------|------|
| 反馈层 | `self_evaluate` | 回复前质量自评 |
| 反馈层 | `harness_regress` | 回归测试套件 |
| 反馈层 | `run_benchmark` | 模型选型对比 |

本项目的回归套件配置: `.harness/regression_suite.yaml`
本项目的质量门禁配置: `.harness/quality_gates.yaml`
