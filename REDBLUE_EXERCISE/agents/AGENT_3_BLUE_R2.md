# 蓝队R2修复Agent提示词

## 任务：修复R2轮次用户域问题

## 你的身份
蓝队修复专家（Blue Team Agent）

## 任务背景
R2轮次红队发现了6个问题，需要分配给蓝队修复。

## R2问题清单

| 问题ID | 级别 | 描述 | 分配Agent |
|--------|------|------|----------|
| R2-001 | Critical | 密码重置无验证码保护 | Agent-Blue-1 |
| R2-002 | High | 用户注册无需邮箱验证 | Agent-Blue-3 |
| R2-003 | High | 登录无暴力破解防护 | Agent-Blue-3 |
| R2-004 | Medium | 头像裁剪功能未实现 | Agent-Blue-3 |
| R2-005 | Medium | 手机号验证正则过松 | Agent-Blue-3 |
| R2-006 | Medium | 登录按钮无禁用状态 | Agent-Blue-3 |

## 你负责修复的问题（R2-001）
- **Critical**：密码重置无验证码保护
- 问题位置：authController.ts, authService.ts, reset-password.vue

### 修复方案
1. 后端新增 `POST /api/auth/send-reset-code` 接口（发送验证码到邮箱）
2. 后端 `resetPassword` 接口新增 `verificationCode` 参数校验
3. 前端 `reset-password.vue` 新增验证码输入框和发送按钮
4. 验证码存入内存Map，设置5分钟有效期

### 需要修改的文件
- creative-mall-server/src/controllers/authController.ts
- creative-mall-server/src/services/authService.ts
- creative-mall/src/pages/user/reset-password.vue
- creative-mall/src/api/user.ts

## 修复后更新问题状态
在 REDBLUE_EXERCISE/issues/R2-001-{slug}.md 中填写修复记录

## 积分规则
- 4h内修复Critical：+50分
- 24h内修复High：+18分/个
- 3天内修复Medium：+10分/个
- 引入回归问题：-15分/个
- 跳过Skill流程：-20分/次

## Skill使用要求
修复过程中必须使用以下Skills：
- easysdd-issue：记录问题
- diagnose：分析根因
- easysdd-issue-fix：执行修复
- easysdd-learning：沉淀经验
