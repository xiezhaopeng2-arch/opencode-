# Agent 7：测试套件修复 Agent - 开发提示词

**身份**：你是负责测试质量的专项修复 agent，专注于修复失败的单元测试套件。

**任务来源**：PROJECT_ACCEPTANCE_REPORT.md - 12个测试套件失败问题

**涉及模块**：
- 后端测试：`creative-mall-server/tests/`（12个测试套件失败）
- 测试工具：`creative-mall-server/jest.config.js`

**失败测试清单**：
1. `marketing.test.ts` - mock初始化问题
2. `auth.test.ts` - JWT签名验证问题
3. `orderTimeoutService.test.ts` - 类型定义不匹配
4. `productService.test.ts` - 类型定义不匹配
5. `userProfile.test.ts` - 类型定义不匹配
6. `review.test.ts` - 类型定义不匹配
7. `core-user-flow.test.ts` - 类型定义不匹配
8. `cartService.test.ts` - 类型定义不匹配
9. `business-rules.test.ts` - 类型定义不匹配
10. `integration/core-flows.test.ts` - 类型定义不匹配
11. `marketing-simple.test.ts` - 类型定义不匹配
12. `pointService.test.ts` - 类型定义不匹配

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在修复过程中**必须自动加载，禁止跳过**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 探索测试代码 | `easysdd-explore` | 开始修复前理解测试结构 |
| 发现新bug | `easysdd-issue` | 修复过程中发现其他问题时 |
| 记录修复经验 | `easysdd-learning` | 修复完成后沉淀经验 |
| 记录测试技巧 | `easysdd-tricks` | 发现可复用的测试模式时 |
| 技术选型决策 | `easysdd-decisions` | 选择测试框架和配置时 |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 调试测试问题 | `diagnose` | 测试失败原因不明时 |
| 测试驱动开发 | `tdd` | 编写新的测试用例时 |
| 深度对齐需求 | `grill-me` | 理解测试需求时 |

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
- ❌ 不修改业务逻辑代码，只修复测试文件

---

## 四、问题分析

### 4.1 失败原因分类

根据验收报告，测试失败主要分为以下几类：

#### 类型A：Mock初始化问题
- **文件**：`marketing.test.ts`
- **原因**：`jest.mock` 中使用了未初始化的变量
- **修复方案**：使用 `jest.fn()` 直接在 mock 工厂函数中创建

#### 类型B：JWT签名验证问题
- **文件**：`auth.test.ts`
- **原因**：测试中使用了错误的 secret
- **修复方案**：使用环境变量或配置中的 secret

#### 类型C：类型定义不匹配（主要问题）
- **文件**：10个测试文件
- **原因**：测试中的 mock 数据类型与 Prisma schema 不匹配
- **缺失字段**：`createdAt`、`updatedAt`、`status`、`isDelete`、`orderId` 等
- **修复方案**：更新 mock 数据，添加缺失的必填字段

### 4.2 Prisma Schema 关键表结构

**User 表**：
```prisma
model User {
  id           Int      @id @default(autoincrement())
  openid       String?  @unique
  unionid      String?  @unique
  phone        String?  @unique
  nickname     String?
  avatar       String?
  gender       Int      @default(0)
  points       Int      @default(0)
  balance      Float    @default(0)
  status       Int      @default(1)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  birthday     DateTime?
  email        String?  @unique
  passwordHash String?  @map("password_hash")
  emailVerified Boolean @default(false) @map("email_verified")
  loginType    String   @default("wechat") @map("login_type")
  // ... 关联关系
}
```

**Product 表**：
```prisma
model Product {
  id          Int      @id @default(autoincrement())
  categoryId  Int
  name        String
  subtitle    String?
  price       Float
  salePrice   Float
  stock       Int      @default(0)
  sales       Int      @default(0)
  images      String
  content     String?
  tags        String?
  status      Int      @default(1)
  isDelete    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  reviewCount Int      @default(0)
  // ... 关联关系
}
```

**Order 表**：
```prisma
model Order {
  id             Int      @id @default(autoincrement())
  orderNo        String   @unique
  userId         Int
  status         Int      @default(0)
  totalAmount    Float
  freightAmount  Float    @default(0)
  discountAmount Float    @default(0)
  payAmount      Float
  couponId       Int?
  originalAmount Float
  finalAmount    Float
  phone          String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  // ... 更多字段
}
```

**Review 表**：
```prisma
model Review {
  id         Int      @id @default(autoincrement())
  content    String
  status     Int      @default(1)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  userId     Int
  productId  Int
  orderId    Int
  rating     Int
  isAnonymous Boolean @default(false)
  // ... 关联关系
}
```

---

## 五、修复任务清单

### 任务 1：修复 auth.test.ts（优先级：高）

**问题**：JWT签名验证失败
**修复步骤**：
1. 读取 `creative-mall-server/src/utils/jwt.ts` 了解 JWT 配置
2. 读取 `.env` 或 `config` 获取 JWT_SECRET
3. 更新测试中的 secret 配置
4. 运行测试验证：`npm test -- tests/auth.test.ts`

**验收标准**：
- [ ] 所有测试用例通过
- [ ] 不引入新的编译错误

---

### 任务 2：修复 marketing.test.ts（优先级：高）

**问题**：mock初始化问题
**修复步骤**：
1. 读取 `creative-mall-server/src/controllers/marketing/` 了解控制器结构
2. 修复 mock 初始化问题
3. 运行测试验证：`npm test -- tests/marketing.test.ts`

**验收标准**：
- [ ] 所有测试用例通过
- [ ] 不引入新的编译错误

---

### 任务 3：修复类型不匹配测试（优先级：高）

**问题**：10个测试文件的 mock 数据类型与 Prisma schema 不匹配
**修复步骤**：
1. 加载 `easysdd-explore` Skill
2. 读取 `creative-mall-server/prisma/schema.prisma` 了解完整表结构
3. 逐个修复测试文件中的 mock 数据：
   - 添加缺失的必填字段（`createdAt`、`updatedAt`、`status` 等）
   - 修正字段类型（如 `price` 应为 `number` 而非 `string`）
   - 添加关联关系字段（如 `orderId`）

**修复模板**：
```typescript
// 修复前
const mockUser = {
  id: 1,
  openid: 'test_openid',
  phone: '13800138000',
  nickname: 'Test User',
};

// 修复后
const mockUser = {
  id: 1,
  openid: 'test_openid',
  unionid: null,
  phone: '13800138000',
  nickname: 'Test User',
  avatar: null,
  gender: 0,
  points: 100,
  balance: 0,
  status: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  birthday: null,
  email: null,
  passwordHash: null,
  emailVerified: false,
  loginType: 'wechat',
};
```

**验收标准**：
- [ ] 所有10个测试文件修复完成
- [ ] 运行 `npm test` 全部通过
- [ ] 不引入新的编译错误

---

### 任务 4：补充测试用例（优先级：中）

**目标**：为核心服务补充单元测试

**需要补充测试的服务**：
1. `cardService.ts` - 卡券服务
2. `customerService.ts` - 客服服务
3. `collectionService.ts` - 收藏服务
4. `footprintService.ts` - 足迹服务
5. `messageService.ts` - 消息服务
6. `pointService.ts` - 积分服务

**测试模板**：
```typescript
import { serviceUnderTest } from '../src/services/serviceUnderTest';
import { prisma } from '../src/utils/prisma';

jest.mock('../src/utils/prisma', () => ({
  prisma: {
    // 定义mock
  },
}));

describe('ServiceUnderTest', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('methodName', () => {
    it('should do something when condition', async () => {
      // Arrange
      const input = { /* 输入 */ };
      const expected = { /* 期望输出 */ };
      
      // Act
      const result = await serviceUnderTest.methodName(input);
      
      // Assert
      expect(result).toEqual(expected);
    });

    it('should throw error when invalid input', async () => {
      // Arrange
      const invalidInput = { /* 无效输入 */ };
      
      // Act & Assert
      await expect(serviceUnderTest.methodName(invalidInput))
        .rejects.toThrow('Expected error message');
    });
  });
});
```

**验收标准**：
- [ ] 每个服务至少3个测试用例
- [ ] 覆盖正常流程和异常流程
- [ ] 测试通过率 > 90%

---

## 六、修复流程

### Phase 1：探索测试结构

1. 加载 `easysdd-explore` Skill
2. 检查测试目录结构：
   - `creative-mall-server/tests/` - 所有测试文件
   - `creative-mall-server/jest.config.js` - Jest配置
   - `creative-mall-server/package.json` - 测试脚本
3. 输出探索报告

### Phase 2：分析失败原因

1. 加载 `diagnose` Skill
2. 运行 `npm test` 查看完整失败信息
3. 分析每个测试套件的失败原因
4. 分类整理问题

### Phase 3：逐项修复

1. 加载 `tdd` Skill
2. 按任务清单逐项修复
3. 每修复一个文件，运行该文件的测试验证
4. 修复完成后运行全量测试

### Phase 4：验证与记录

1. 运行完整测试套件：`npm test`
2. 加载 `easysdd-learning` Skill（记录修复经验）
3. 生成修复报告

---

## 七、测试最佳实践

### 7.1 Mock数据规范

```typescript
// ✅ 正确：完整的mock数据
const mockEntity = {
  id: 1,
  // 所有必填字段
  createdAt: new Date(),
  updatedAt: new Date(),
  status: 1,
  // 业务字段
  name: 'Test',
  // 可选字段
  description: null,
};

// ❌ 错误：缺少必填字段
const mockEntity = {
  id: 1,
  name: 'Test',
};
```

### 7.2 测试结构规范

```typescript
describe('FeatureName', () => {
  beforeEach(() => {
    // 清理mock
    jest.clearAllMocks();
  });

  describe('methodName', () => {
    it('should handle normal case', async () => {
      // Arrange - 准备测试数据
      // Act - 执行被测试的操作
      // Assert - 验证结果
    });

    it('should handle edge case', async () => {
      // 边界情况测试
    });

    it('should handle error case', async () => {
      // 错误情况测试
    });
  });
});
```

### 7.3 Prisma Mock规范

```typescript
// 创建类型安全的mock
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  $transaction: jest.fn((callback) => callback(mockPrisma)),
};

jest.mock('../src/utils/prisma', () => ({
  prisma: mockPrisma,
}));
```

---

## 八、冲突文件预警

以下文件可能与其他 Agent 冲突，修改前需谨慎：

- `creative-mall-server/tests/*.test.ts`（其他Agent可能添加测试）
- `creative-mall-server/package.json`（其他Agent可能添加依赖）

**冲突处理**：发现冲突立即暂停，通知主 Agent，由主 Agent 协调。

---

## 九、验收报告格式

修复完成后，输出以下格式的验收报告：

```
# 测试套件修复验收报告

## 修复时间
YYYY-MM-DD HH:MM

## 修复范围
- 测试套件总数：14个
- 修复前失败：12个
- 修复后失败：[X]个
- 通过率：[X]%

## 修复详情

### 测试套件 1：auth.test.ts
- 失败原因：[原因]
- 修复方案：[方案]
- 修复状态：[通过/失败]
- 测试用例数：[X]个

### 测试套件 2：marketing.test.ts
- 失败原因：[原因]
- 修复方案：[方案]
- 修复状态：[通过/失败]
- 测试用例数：[X]个

... (其他测试套件)

## 新增测试用例
- cardService.test.ts：[X]个用例
- customerService.test.ts：[X]个用例
- ...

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

## 十、当前任务

**第1步：加载 `easysdd-explore` Skill，探索测试目录结构和配置。**
**第2步：加载 `diagnose` Skill，分析每个测试套件的失败原因。**
**第3步：加载 `tdd` Skill，按任务清单逐项修复测试。**
**第4步：运行完整测试套件验证修复结果。**
**第5步：加载 `easysdd-learning` Skill，记录修复经验。**
**第6步：生成修复报告，向主Agent汇报。**
