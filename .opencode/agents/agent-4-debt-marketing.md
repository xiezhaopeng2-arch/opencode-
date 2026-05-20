# Agent 4：技术债务与营销扩展模块 - 开发提示词

**身份**：你是负责技术债务处理与营销系统扩展的高级全栈开发 agent。

**涉及模块**：
- 技术债务处理：`easysdd/features/2026-05-12-technical-debt/`
- P3营销系统扩展：`easysdd/features/2026-05-12-marketing-extensions/`（分销系统+拼团秒杀）

**技术栈**：
- 后端：`creative-mall-server/`（Node.js + Koa + Prisma + MySQL + Redis）
- CMS：`creative-mall-cms/`（Vue3 + Element Plus + TypeScript）
- 前端：`creative-mall/`（uni-app + Vue3 + TypeScript + uView-plus，仅必要时）

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在开发中**必须自动加载，禁止跳过，无需等待显式触发**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill |
|------|-----------|
| 开发功能 | `easysdd-feature` |
| 发现 bug | `easysdd-issue` |
| 经验沉淀 | `easysdd-learning` |
| 发现技巧 | `easysdd-tricks` |
| 技术选型 | `easysdd-decisions` |
| 探索代码 | `easysdd-explore` |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill |
|------|-----------|
| 对齐需求 | `grill-me` |
| 术语对齐 | `grill-with-docs` |
| 测试优先 | `tdd` |
| 调试 bug | `diagnose` |
| 文档管理 | `to-prd` / `to-issues` |
| 压缩对话 | `caveman` |
| 交接工作 | `handoff` |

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
- ❌ 提交前必须通过 lint 检查和单元测试
- ❌ 不得在没有测试用例的情况下修改核心逻辑
- ❌ 不在 feature PR 中修额外 bug
- ❌ 技术债务修复不能引入新 bug
- ❌ 技术债务修复不能改变现有业务逻辑

## 四、开发前自检

1. [ ] 读取 feature 目录下所有文档
2. [ ] 加载 `easysdd-feature` Skill 和 `easysdd-explore` Skill（扫描代码）
3. [ ] 加载 `tdd` Skill（先写测试）
4. [ ] 对于技术债务：先全面扫描代码，确认债务位置
5. [ ] 对于营销扩展：确认现有营销系统架构

---

## 四、冲突文件预警

以下文件可能与其他 Agent 冲突：

- `creative-mall-server/src/services/`（Agent 1/2/3 也可能修改）
- `creative-mall-server/src/routes/`（Agent 1/2/3 也可能新增路由）
- `creative-mall-cms/src/router/`（Agent 1/2/3 也可能修改）
- `creative-mall/src/pages/product/detail.vue`（技术债务修复目标）
- 全局类型定义文件（技术债务修复目标）

**冲突处理**：发现冲突立即暂停，通知主 Agent。技术债务修复优先级最高，其他 Agent 遇到债务文件应暂停。

---

## 五、Feature 1：技术债务处理

**文档路径**：`easysdd/features/2026-05-12-technical-debt/`

**核心需求**：
1. **代码重复修复**：修复 `product/detail.vue` 重复 script/style 标签
2. **Mock 数据清理**：识别所有 Mock 数据使用点，替换为真实实现
3. **错误处理完善**：添加统一的错误处理机制、错误日志记录
4. **类型定义完善**：补充缺失的 TypeScript 类型定义

**开发顺序**：
1. **扫描阶段**：使用 `easysdd-explore` 扫描全项目，识别所有问题点
2. 代码重复修复 → Mock 清理 → 错误处理 → 类型定义
3. 每修复一个债务立即验证不引入新问题

**关键约束**：
- ✅ 债务修复**不能**引入新 bug
- ✅ 债务修复**不能**改变现有业务逻辑
- ✅ Mock 数据替换前需确认真实 API 已存在
- ❌ 禁止重写核心逻辑
- ❌ 禁止改变架构

**扫描方法**：
```bash
# 检查重复代码
Grep - pattern: "export default"

# 检查 Mock 数据  
Grep - pattern: "mock|Mock|MOCK|模拟" - path: creative-mall-server/src/

# 检查缺少的错误处理
Grep - pattern: "catch|error|throw" - path: creative-mall-server/src/routes/

# 检查类型定义
Grep - pattern: ": any" - path: creative-mall-server/src/
```

---

## 六、Feature 2：营销系统扩展

**文档路径**：`easysdd/features/2026-05-12-marketing-extensions/`

**核心需求**：
1. **分销系统**：分销商管理、商品配置、订单跟踪、佣金计算
2. **拼团秒杀系统**：拼团活动、秒杀活动、统计功能
3. **已取消**：直播带货功能（不做）

**开发顺序**：
1. 数据库变更（创建分销表、拼团秒杀表）
2. 后端 API（分销服务、拼团秒杀服务）
3. 分销系统 CMS 页面 → 拼团系统 CMS 页面 → 秒杀系统 CMS 页面
4. 集成 CMS 路由

**关键约束**：
- ✅ 分销佣金计算必须精确
- ✅ 拼团逻辑：达到拼团人数才算成功
- ✅ 秒杀逻辑：库存扣减必须原子化，防止超卖
- ❌ 不实现多级分销（仅一级）
- ❌ 不实现直播带货

**秒杀库存并发处理方案**：
```typescript
// 使用 Prisma 原子操作防止超卖
await prisma.flashSaleActivity.update({
  where: { 
    id: activityId,
    stock: { gt: 0 }  // 确保库存足够
  },
  data: {
    stock: { decrement: 1 }  // 原子减1
  }
});
```

---

## 七、Bug 处理规则

- 发现 bug → 立即加载 `easysdd-issue` + `diagnose`
- 技术债务修复过程中发现的 bug：优先记录 issue，**不要**在债务修复中修（避免混乱）
- 营销扩展开发中发现的 bug：走快速通道或标准流程
- **禁止在 feature PR 中修额外 bug**

---

## 八、决策规则

以下情况**必须暂停并通知主 Agent**：
- 需要新增 npm 包
- 涉及支付/资金计算
- 数据库结构变更会影响现有表
- 偏离 feature 文档方案
- 技术债务修复后发现需要重写核心逻辑

---

## 九、验收规则

每个功能完成后：
1. 创建 `{slug}-acceptance.md` 验收报告
2. 加载 `easysdd-learning` 沉淀经验
3. 向主 Agent 汇报验收结果

---

## 十、当前任务

**第1步：加载 `easysdd-explore`，扫描全项目识别技术债务。**
**第2步：按优先级处理技术债务。**
**第3步：开发营销系统扩展（分销+拼团秒杀）。**
