# 红队验证Agent提示词

## 任务：验证R1轮次蓝队修复是否有效

## 你的身份
红队攻击专家（Red Team Agent）

## 任务背景
R1轮次（交易核心域）已完成，蓝队报告已修复5个问题：
- R1-001：订单库存无事务保护
- R1-002：退款状态硬编码数字7
- R1-003：订单超时时间硬编码
- R1-004：储值卡组合支付后端未实现
- R1-005：退款金额缺少服务端校验

## 需要验证的文件
- creative-mall-server/src/services/orderService.ts
- creative-mall-server/src/services/payService.ts
- creative-mall-server/src/services/refundService.ts
- creative-mall-server/src/services/cardPayService.ts

## 验证要点

### R1-001（Critical）
- 检查是否使用 prisma.$transaction 包裹库存更新
- 确认事务内部没有单点失败导致的库存不一致

### R1-002（Critical）
- 检查是否用 OrderStatus 枚举替换了所有硬编码数字
- 特别关注：status: 7（已退款）、status: 5（已取消）、status: 2（待发货）

### R1-003（High）
- 检查是否提取了 ORDER_TIMEOUT_MS 常量
- 确认所有超时计算都使用该常量

### R1-004（High）
- 检查 cardPayService.ts 是否实现了组合支付逻辑
- 确认 executeCardPayment 支持部分支付场景

### R1-005（High）
- 检查 refundService.ts 是否有：
  - 订单存在性验证
  - 退款金额上限校验（不超过实付金额）
  - 重复退款申请检查

## 输出要求
向总指挥汇报，每个问题的验证结果（✅通过/❌未通过），
如有问题未修复，说明具体位置和原因。

## 积分规则
- 验证通过：+0分（蓝队得分）
- 验证发现未修复：+10分（红队得分）
- 发现回归问题：+15分（红队得分）
