# 贡献指南

感谢您考虑为本项目做出贡献！本文档将帮助您了解如何参与项目开发。

## 行为准则

本项目采用贡献者公约作为行为准则。参与本项目即表示您同意遵守其条款。请阅读 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) 了解详情。

## 如何贡献

### 报告Bug

如果您发现了bug，请通过 GitHub Issues 提交bug报告。提交前请：

1. 检查是否已有相同问题的issue
2. 使用bug报告模板
3. 提供详细的复现步骤
4. 附上相关的日志或截图

### 提出新功能

如果您有新功能的想法，请：

1. 先通过 Issue 讨论，确保功能符合项目方向
2. 使用功能请求模板
3. 详细描述功能需求和使用场景

### 提交代码

#### 分支管理规范

本项目采用 Git Flow 工作流：

- `main`: 生产分支，保护分支，只能通过PR合并
- `develop`: 开发分支，日常开发的基础分支
- `feature/*`: 功能分支，从develop创建
- `hotfix/*`: 热修复分支，从main创建
- `release/*`: 发布分支，从develop创建

#### 开发流程

1. **Fork & Clone**
   ```bash
   git clone https://github.com/your-username/creative-mall.git
   cd creative-mall
   ```

2. **创建功能分支**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/your-feature-name
   ```

3. **开发和测试**
   - 编写代码
   - 编写单元测试
   - 确保所有测试通过
   - 确保代码符合规范

4. **提交代码**
   ```bash
   git add .
   git commit -m "feat: add some feature"
   ```

5. **推送到远程**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **创建 Pull Request**
   - 在 GitHub 上创建 PR
   - 填写 PR 模板
   - 等待代码审查

#### Commit Message 规范

本项目采用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

**格式**:
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type（必填）**:
- `feat`: 新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码格式调整（不影响功能）
- `refactor`: 重构（既不是新功能也不是bug修复）
- `perf`: 性能优化
- `test`: 测试相关
- `chore`: 构建/工具相关
- `ci`: CI配置相关
- `revert`: 回退提交

**Scope（可选）**:
- `server`: 后端相关
- `client`: 前端小程序相关
- `cms`: CMS后台相关
- `docs`: 文档相关

**示例**:
```
feat(client): add shopping cart feature

- Add cart page UI
- Implement cart item management
- Add cart API integration

Closes #123
```

```
fix(server): fix order status transition bug

The order status was not correctly updated after payment.

Fixes #456
```

#### Pull Request 规范

**标题格式**: `[Type] Brief description`

**PR描述应包含**:
1. **变更说明**: 简要描述本次变更的内容
2. **变更类型**: 
   - [ ] Bug修复
   - [ ] 新功能
   - [ ] 重构
   - [ ] 文档更新
   - [ ] 其他
3. **测试情况**: 描述如何测试这些变更
4. **相关Issue**: 关联的Issue编号
5. **截图**: 如有UI变更，请附上截图

**代码审查**:
- 至少需要1位审查者批准
- 所有CI检查必须通过
- 解决所有审查意见后才能合并

## 代码规范

### 通用规范

- 使用 EditorConfig 保持编辑器配置一致
- 使用 ESLint 进行代码检查
- 使用 Prettier 进行代码格式化
- 编写清晰的注释
- 遵循 DRY（Don't Repeat Yourself）原则
- 遵循 SOLID 原则

### TypeScript 规范

- 使用 TypeScript strict 模式
- 为所有函数添加类型注解
- 避免使用 `any` 类型
- 使用 interface 定义数据结构
- 使用 enum 定义常量

### Vue 规范

- 遵循 [Vue 官方风格指南](https://v3.vuejs.org/style-guide/)
- 使用 Composition API
- 组件命名使用 PascalCase
- Props 必须定义类型
- 使用 setup 语法糖

### Git 规范

- 保持提交原子性，每次提交只做一件事
- 提交信息使用中文或英文，保持一致
- 避免提交无关文件
- 定期同步远程分支

## 测试规范

### 单元测试

- 所有新功能必须编写单元测试
- 测试覆盖率要求 >= 80%
- 使用 Jest 作为测试框架
- 测试文件命名: `*.test.ts` 或 `*.spec.ts`

### 集成测试

- API 接口必须编写集成测试
- 测试所有正常和异常流程
- 使用测试数据库

### E2E测试

- 核心业务流程必须编写E2E测试
- 使用 Cypress 或 Playwright

## 文档规范

- 所有 API 必须有文档
- 使用 Swagger/OpenAPI 生成 API 文档
- README 保持更新
- 重要的架构决策记录在 ADR 文档中

## 发布流程

1. 从 `develop` 创建 `release/*` 分支
2. 更新版本号和 CHANGELOG
3. 进行全面测试
4. 合并到 `main` 和 `develop`
5. 打 tag 并发布
6. 部署到生产环境

## 获取帮助

- 查看 [Wiki](../../wiki)
- 在 [Discussions](../../discussions) 中提问
- 联系维护者

## 许可证

提交代码即表示您同意您的代码将根据项目的许可证进行授权。

---

再次感谢您的贡献！🎉
