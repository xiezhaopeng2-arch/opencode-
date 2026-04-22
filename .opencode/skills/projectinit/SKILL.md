---
name: projectinit
description: 项目治理骨架初始化器，供显式命令调用；支持空参启动、分轮提问、边界锁定后落盘与受控自动执行。
---

# projectinit

把 `/projectinit` 视为"项目文档真源初始化器 + 需求收集器 + 受控执行入口"。

它的职责不是直接写业务代码，而是先建立治理骨架，再通过对话收集第一阶段边界；只有在边界被确认锁定后，才把正式项目事实 materialize 到 `AGENTS.md` 与 `.project_docs/`，之后才允许进入受控自动执行模式。

## 触发规则

- 仅在用户显式输入 `/projectinit` 时执行
- 支持两种形式：
  - `/projectinit`
  - `/projectinit <一段基本诉求>`
- 不因自然语言近义表达自动触发
- 不在会话开始时自行触发

## 核心原则

- 文档先于实现；初始化和收集阶段不默认进入业务代码编写
- 已存在的治理文件优先保护；默认只补齐缺失项，不覆盖已有内容
- `AGENTS.md` 负责执行协议、状态机、checkpoint 与停止条件
- `.project_docs/` 是项目级 durable memory，但正式事实必须在边界锁定后再写入
- `Collecting` 期间不把未锁定事实写进正式真源文档
- 所有未知项必须显式标注为 `[TBD]` 或 `[PENDING_INVESTIGATION]`
- 每个步骤/任务在标记完成前，必须通过其定义的验证门；未通过验证的，不得视为已完成
- 只有用户显式授权后，才允许进入自动执行模式

## 标准结果

执行 `/projectinit` 后，目标目录应得到以下结果：

```text
<project>/
├── AGENTS.md
└── .project_docs/
    ├── 00_Manifest.md
    ├── 01_Roadmap.md
    ├── 02_Context_Log.md
    ├── 03_Environment.md
    ├── 04_Testing_QA.md
    └── 05_Execution_Log.md
```

## 六种状态

### 1. `Bootstrap`

只负责创建或补齐文档骨架。

- 允许：创建空骨架、写 schema、写未 materialized 标记
- 禁止：写入正式项目事实

### 2. `Collecting`

用于空参启动、碎片输入、初始需求访谈与信息补齐。

- 允许：提问、总结、去重、标冲突、把访谈摘要写入 `02_Context_Log.md`
- 禁止：将未锁定事实写入 `00_Manifest.md`、`01_Roadmap.md`、`03_Environment.md`、`04_Testing_QA.md`

### 3. `Boundary Locked`

表示第一阶段边界已得到用户确认。

- 允许：准备一次性 materialization
- 禁止：在未确认边界变化时继续扩写正式文档

### 4. `Materialized`

表示正式项目事实已从收集结果落盘到 `Manifest / Roadmap / Environment / QA`。

- 允许：将这些文档视为项目真源
- 允许：在需要时进入 `Auto`

### 5. `Auto`

用于用户显式授权后的受控执行模式。

- 只执行被标记为 `[auto]` 的任务
- 到达 `[checkpoint]`、`[external]` 或 stop-loss 时必须停下并汇报
- 所有执行与 sub-agent 摘要写入 `05_Execution_Log.md`

### 6. `frozen`

用于自动执行被 stop-loss、致命错误、3-strike 触发、协议冲突或用户显式叫停后冻结。

- 禁止：继续自动推进
- 允许：记录停点与失败摘要、等待重新授权、将模式恢复到 `Boundary Locked`、`Materialized` 或重新进入 `Auto`

## 工作流

按以下顺序执行，不要跳步。

### 第 1 步：确认目标目录

- 默认以当前工作目录作为目标项目根目录
- 若用户显式给出目录，则以用户给定目录为准
- 先检查目标目录是否存在，再检查以下文件和目录：
  - `AGENTS.md`
  - `.project_docs/`
  - `.project_docs/00_Manifest.md`
  - `.project_docs/01_Roadmap.md`
  - `.project_docs/02_Context_Log.md`
  - `.project_docs/03_Environment.md`
  - `.project_docs/04_Testing_QA.md`
  - `.project_docs/05_Execution_Log.md`

### 第 2 步：识别当前治理状态

按以下规则归类：

- `empty`：`AGENTS.md` 与 `.project_docs/` 都不存在
- `agents_only`：仅存在 `AGENTS.md`
- `docs_only`：仅存在 `.project_docs/`
- `partial`：`.project_docs/` 存在但核心文件不全
- `ready`：`AGENTS.md` 与核心文件都已存在

### 第 3 步：Bootstrap 骨架

默认策略是"只补齐缺失文件"。

- 若状态为 `empty`：创建 `AGENTS.md` 和全部核心文档
- 若状态为 `agents_only`：保留现有 `AGENTS.md`，只创建 `.project_docs/` 与缺失文档
- 若状态为 `docs_only`：保留现有 `.project_docs/`，只创建缺失的 `AGENTS.md`
- 若状态为 `partial`：只创建缺失项，不重写已存在文档
- 若状态为 `ready`：不改写现有文件，只进入恢复逻辑

Bootstrap 阶段只允许写：

- schema 标题
- 未 materialized 标记
- 初始化说明

### 第 4 步：读取当前输入并进入 `Collecting`

将 `/projectinit` 后面的内容视为"初始诉求"。

- 若用户没有提供诉求：进入 `Collecting`，从零开始访谈
- 若用户提供的是一句或一小段诉求：先把这段内容记为"初始线索"，再进入 `Collecting`
- 若当前项目已经处于 `Materialized`：跳过访谈，直接按需要恢复执行

进入 `Collecting` 时，必须立即把 `00_Manifest.md` 中的 `Execution Mode` 持久化为 `Collecting`。

### 第 5 步：按轮次提问

使用分轮提问，而不是一次性追问全部内容。

#### 提问规则

- 每轮最多 3 个问题
- 优先问会改变目标、边界、成功标准和执行方式的问题
- 能从现有代码、目录、配置或文档读出的，不问用户
- 每轮回答后，先总结已确认内容，再写入 `02_Context_Log.md` 的收集摘要
- 若存在冲突信息，先记录冲突，不自行猜测合并

#### Round 1：项目身份与目标

- 项目名称
- 一句话目标
- 这个项目解决什么问题

#### Round 2：范围与非目标

- 本轮最关心的范围
- 明确不做什么
- 成功完成的判断标准

#### Round 3：技术与环境

- 预期技术栈或现有技术线索
- 不能碰的环境、目录、服务、敏感资源
- 开发 / 生产边界

#### Round 4：执行与验证

- 当前最高优先级
- 第一批任务顺序
- 验证偏好与 milestone checkpoint
- 是否授权后续进入 `Auto`

### 第 6 步：Collecting 期间的写入规则

在 `Collecting` 期间：

- `AGENTS.md`：只保留协议和状态机，不写具体项目事实
- `00_Manifest.md`：只保留 skeleton 与 `Execution Mode` 占位，不写正式目标/场景/技术栈
- `01_Roadmap.md`：只保留 skeleton 与标签说明，不写正式任务清单
- `02_Context_Log.md`：记录每轮问答摘要、假设、不确定性、冲突、边界提案
- `03_Environment.md`：只保留 skeleton 和 secret 规则，不写正式环境结论
- `04_Testing_QA.md`：只保留 schema 和"尚未 materialize"说明，不写正式验收结论
- `05_Execution_Log.md`：在 `Auto` 前保持空白骨架，不写 collect/bootstrap session

### 第 7 步：Boundary Locked

只有当用户明确确认"第一阶段边界成立"或等价锁定信号后，才允许从 `Collecting` 进入 `Boundary Locked`。

进入 `Boundary Locked` 时，必须立即把 `00_Manifest.md` 中的 `Execution Mode` 持久化为 `Boundary Locked`。

此时要做的不是继续提问，而是：

- 生成一份最终边界摘要
- 检查 blocking 信息是否已足够
- 准备一次性 materialize

### 第 8 步：`concrete_enough` gate

只有满足以下最小门槛，才可进入 `Materialized`：

1. 已���定��目名与一句话目标
2. 已锁定至少两个使用场景
3. 已锁定至少一个非目标
4. 已锁定当前阶段和第一优先级
5. 已锁定核心技术线索或明确标注技术待定但不阻塞
6. 已锁定开发/生产边界与敏感资源约束
7. 已锁定首个 milestone 的验收标准
8. 已为每个即将 materialize 的文档定义至少一条可执行的验证规则

注意：`concrete_enough` 必须是 value-based gate，而不是字段存在 gate。以下内容不能被视为"已具体化"：

- `[TBD]`
- `[PENDING_INVESTIGATION]`
- 模板默认占位文本
- 空白字段

### 第 9 步：Materialize 正式文档

只有在 `Boundary Locked` 且通过 `concrete_enough` 后，才允许把正式事实一次性写入：

- `00_Manifest.md`：项目身份、目标、场景、非目标、当前阶段、Execution Mode、Stop-Loss
- `01_Roadmap.md`：阶段任务、最高优先级、锁定的下一步、任务标签、每个任务的验证方式
- `03_Environment.md`：目录、环境、敏感资源、可用/禁用边界
- `04_Testing_QA.md`：当前接受标准、milestone 验证口径、每步验证规则

此时：

- `02_Context_Log.md` 记录"为什么这样锁边界并 materialize"
- `00_Manifest.md` 的 `Execution Mode` 切换为 `Materialized`

Materialize 后，必须立即对已写入的文档执行验证：检查所有文档可被正常读取、schema 完整、无占位符残留。若验证失败，回退到 `Boundary Locked` 并修正后重试。

### 第 9.1 步：ready / recovery 分支

若目标目录状态为 `ready`，按以下顺序恢复：

1. 若 `Execution Mode = Bootstrap | Collecting | Boundary Locked`：恢复到收集/锁边界流程，不读取正式任务真源
2. 若 `Execution Mode = Materialized`：读取 `01_Roadmap.md`、`03_Environment.md`、`04_Testing_QA.md`，恢复到可执行准备态
3. 若 `Execution Mode = Auto`：读取 `01_Roadmap.md` 与 `05_Execution_Log.md`，恢复自动执行上下文
4. 若 `Execution Mode = frozen`：先读取停点原因，再根据用户新授权恢复到 `Boundary Locked`、`Materialized` 或 `Auto`

### 第 10 步：进入自动执行模式的条件

`Auto` 必须满足全部条件：

1. 用户显式授权自动推进
2. 当前状态已经是 `Materialized`
3. `01_Roadmap.md` 中存在 `[auto]` 任务
4. 已定义 checkpoint 和 stop-loss

在真正进入 `Auto` 前，必须先把 `00_Manifest.md` 中的 `Execution Mode` 持久化为 `Auto`，再开始读取自动执行任务。

### 第 11 步：自动执行循环

当进入 `Auto`：

1. 读取 `01_Roadmap.md` 中按顺序排列、未完成且带 `[auto]` 的任务
2. 一次只推进一个主任务
3. 每个任务完成后：
   - 执行该任务定义的验证规则（构建、测试、lint、手动检查清单等）
   - 若验证通过：更新 `01_Roadmap.md` 状态为 `done`，更新 `04_Testing_QA.md`，将摘要写入 `05_Execution_Log.md`
   - 若验证未通过：标记为 `blocked`，触发 3-strike 评估（见下文）
4. 若当前任务同时带有 `[checkpoint]` 标签，或已达到 manifest 中定义的 checkpoint 间隔：
   - 写入 `02_Context_Log.md` 的 checkpoint 摘要
   - 向用户汇报当前进度
5. 若遇到 `[external]` 任务、致命错误或 stop-loss：
   - 立刻停止自动推进
   - 将 `Execution Mode` 切换为 `frozen`
   - 报告原因与当前停点

### 第 11.1 步：Step Verification Gate（步骤验证门）

每个任务在 `01_Roadmap.md` 中必须包含 `verification` 字段，定义该任务"完成"的可执行验证方式：

- 若任务产出的是代码：验证方式应包括构建或测试命令，且必须通过零错误
- 若任务产出的是文档或配置：验证方式应包括可被正常解析/读取的检查步骤
- 若任务产出的是架构或设计：验证方式应包括与已有决策和约束的一致性判断
- 验证必须在��记��务状态为 `done` 之前执行；未通过验证 = 任务未完成

### 第 11.2 步：3-Strike Rule（三击暂停规则）

在自动执行期间，若同一个问题（同一 task_id 或同一技术阻塞点）尝试了 3 次不同方向仍未能通过验证或解决，必须执行以下动作：

1. 立刻停止当前任务的自动推进
2. 将 `01_Roadmap.md` 中该任务状态标记为 `blocked`，并记录 3 次尝试的摘要到 `05_Execution_Log.md`
3. 将 `00_Manifest.md` 的 `Execution Mode` 切换为 `frozen`
4. 向用户报告：已尝试的 3 个方向、每次失败的原因、当前阻塞点，并请求人工提供解决思路
5. 若同一 session 中已触发 3-strike 的任务总数 ≥ 2，则整个自动执行必须暂停，等待用户全面介入

## 任务标签规则

在 `01_Roadmap.md` 中允许以下标签：

- `[auto]`：可在自动模式中直接推进
- `[checkpoint]`：执行后必须和用户同步进度
- `[external]`：需要用户或外部条件，不能自动越过
- `[blocked]`：当前不可推进

这些标签是可叠加属性，不是互斥状态。

解释规则：

- `[auto]` 决定任务是否允许自动执行
- `[checkpoint]` 决定该任务完成后是否必须汇报
- `[external]` 是硬停止条件；即使同时带 `[auto]`，也不能自动越过
- `[blocked]` 是硬停止条件；必须先解除阻塞

## 日志与恢复游标规则

- `02_Context_Log.md`：只记录访谈摘要、决策、假设、不确定性、风险、checkpoint 摘要
- `05_Execution_Log.md`：只记录 `Materialized` 之后的 session 级执行流水、task id、sub-agent 摘要、停止原因
- 唯一恢复游标以 `01_Roadmap.md` 中的任务状态和 task id 为准

## 验证结果

每次 refinement 或初始化后至少验证：

1. 根目录 `AGENTS.md` 存在且非空
2. `.project_docs/00_Manifest.md` 至 `05_Execution_Log.md` 存在
3. `00_Manifest.md` 中存在未 materialized 标记与 `Execution Mode`
4. `01_Roadmap.md` 在 materialize 前不含正式任务清单，只保留 schema
5. `02_Context_Log.md` 中存在逆序记录，且包含"假设""不确定性"
6. `03_Environment.md` 在 materialize 前不含正式环境结论
7. `04_Testing_QA.md` 在 materialize 前不含正式 milestone 验收结论
8. `05_Execution_Log.md` 在 `Auto` 前不含真实执行流水
9. `02_Context_Log.md`、`01_Roadmap.md`、`05_Execution_Log.md` 不含伪历史、伪任务或伪 session 行
10. `01_Roadmap.md` 在 `Materialized` 后的每个正式任务都显式包含 `task_id`、`status`、`tags`、`title`、`verification`
11. `01_Roadmap.md` 中不存在状态为 `done` 但 `verification` 未通过的任务
12. `00_Manifest.md` 的 Stop-Loss 中包含 3-strike 触发条件和动作定义