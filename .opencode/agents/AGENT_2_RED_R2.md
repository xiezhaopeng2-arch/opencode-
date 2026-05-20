# 红队Agent-2：R2用户域测试

## 任务
对R2轮次用户域进行测试，发现并报告问题

## 读取文件
请先读取 `REDBLUE_EXERCISE/agents/AGENT_2_RED_R2.md` 获取完整的测试矩阵

## 测试域
用户域：登录、注册、密码重置、个人信息、收货地址

## 测试文件
- creative-mall-server/src/services/authService.ts
- creative-mall-server/src/services/userService.ts
- creative-mall/src/pages/user/*.vue

## 输出要求
创建问题报告到 `REDBLUE_EXERCISE/issues/R2-{编号}-{slug}.md`
每个问题单独一个文件，格式参考 `REDBLUE_EXERCISE/issues/ISSUE_TEMPLATE.md`

## 注意事项
- 测试6个场景：微信登录、邮箱登录、用户注册、个人信息修改、收货地址管理、密码重置
- 每个问题必须包含：问题描述、复现步骤、证据（文件+行号）
- 完成后汇报给总指挥