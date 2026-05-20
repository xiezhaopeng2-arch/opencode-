# 蓝队Agent-3：R2用户域问题修复

## 任务
修复R2轮次中分配给你的4个问题

## 读取文件
请先读取 `REDBLUE_EXERCISE/agents/AGENT_3_BLUE_R2.md` 获取完整的问题清单和修复方案

## 你负责的问题

### R2-002 (High) - 用户注册无需邮箱验证
- 位置：authController.ts, authService.ts
- 修复：新增 sendEmailCode 接口，emailRegister 必须验证邮箱验证码

### R2-003 (High) - 登录无暴力破解防护
- 位置：authService.ts emailLogin 函数
- 修复：连续5次失败锁定15分钟

### R2-004 (Medium) - 头像裁剪功能未实现
- 位置：profile-edit.vue
- 修复：移除虚假的"裁剪后上传"选项

### R2-005 (Medium) - 手机号验证正则过松
- 位置：address.vue
- 修复：正则改为 `/^1[3-9]\d{9}$/`

### R2-006 (Medium) - 登录按钮无禁用状态
- 位置：login.vue
- 修复：新增 loading ref 和 disabled 属性

## 修复后
更新 `REDBLUE_EXERCISE/SCOREBOARD.md` 中对应问题的状态为"已修复"

## 注意事项
- 必须使用 easysdd-issue 进行问题修复流程
- 修复完成后填写各问题报告中的"蓝队修复记录"
- 完成后汇报给总指挥