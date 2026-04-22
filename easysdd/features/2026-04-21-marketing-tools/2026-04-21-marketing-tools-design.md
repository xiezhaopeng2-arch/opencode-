---
doc_type: feature-design
title: 营销工具模块完整实现
version: 1.0
created: 2026-04-21
status: draft
---

# 营销工具模块完整实现设计方案

## 需求摘要
广西规划馆文创商城需要一套完整的营销工具来提升用户参与度和销售转化。营销工具模块包含四个核心子功能：
1. **优惠券管理（高级功能）**：创建优惠券模板、设置使用规则、用户领取、核销、批量发放、过期提醒、使用统计
2. **积分系统（高级功能）**：积分获取、积分消耗、积分余额查询、积分有效期、积分等级、积分过期提醒
3. **促销活动（基础功能）**：限时折扣、满减活动、活动创建和管理
4. **营销数据分析（高级功能）**：用户行为统计、营销效果报表、数据导出、ROI分析、用户画像、趋势分析

## 设计方案

### 整体架构设计
营销工具模块采用分层架构设计：
```
┌─────────────────────────────────────────┐
│            前端界面层                    │
│  (CMS后台 + 用户前台)                   │
├─────────────────────────────────────────┤
│            API接口层                    │
│  (RESTful API + 权限控制)               │
├─────────────────────────────────────────┤
│            业务逻辑层                    │
│  (优惠券服务 + 积分服务 + 活动服务)      │
├─────────────────────────────────────────┤
│            数据访问层                    │
│  (MySQL + Redis缓存)                    │
└─────────────────────────────────────────┘
```

### 数据库设计

#### 1. 优惠券相关表
```sql
-- 优惠券模板表
CREATE TABLE coupon_templates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '优惠券名称',
  type ENUM('fixed', 'percentage') NOT NULL COMMENT '优惠类型：fixed-满减，percentage-折扣',
  value DECIMAL(10,2) NOT NULL COMMENT '优惠值',
  min_amount DECIMAL(10,2) DEFAULT 0 COMMENT '最低消费金额',
  total_count INT NOT NULL COMMENT '发放总数',
  used_count INT DEFAULT 0 COMMENT '已使用数量',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  end_time DATETIME NOT NULL COMMENT '结束时间',
  status ENUM('active', 'inactive', 'expired') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 用户优惠券表
CREATE TABLE user_coupons (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  coupon_template_id INT NOT NULL COMMENT '优惠券模板ID',
  code VARCHAR(50) UNIQUE NOT NULL COMMENT '优惠券码',
  status ENUM('unused', 'used', 'expired') DEFAULT 'unused',
  used_time DATETIME COMMENT '使用时间',
  order_id INT COMMENT '使用订单ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (coupon_template_id) REFERENCES coupon_templates(id)
);
```

#### 2. 积分相关表
```sql
-- 积分规则表
CREATE TABLE points_rules (
  id INT PRIMARY KEY AUTO_INCREMENT,
  rule_type ENUM('consume', 'signin', 'activity', 'other') NOT NULL COMMENT '规则类型',
  points_value INT NOT NULL COMMENT '积分值',
  description VARCHAR(200) COMMENT '规则描述',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户积分表
CREATE TABLE user_points (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  total_points INT DEFAULT 0 COMMENT '总积分',
  available_points INT DEFAULT 0 COMMENT '可用积分',
  level INT DEFAULT 1 COMMENT '积分等级',
  expire_time DATETIME COMMENT '积分过期时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY idx_user_id (user_id)
);

-- 积分流水表
CREATE TABLE points_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  type ENUM('income', 'expense') NOT NULL COMMENT '类型：income-收入，expense-支出',
  points INT NOT NULL COMMENT '积分数量',
  source ENUM('order', 'signin', 'activity', 'exchange', 'refund') NOT NULL COMMENT '来源',
  source_id INT COMMENT '来源ID',
  description VARCHAR(200) COMMENT '描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 3. 促销活动相关表
```sql
-- 促销活动表
CREATE TABLE promotions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL COMMENT '活动名称',
  type ENUM('discount', 'full_reduction') NOT NULL COMMENT '活动类型',
  config JSON NOT NULL COMMENT '活动配置（折扣率、满减规则等）',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  end_time DATETIME NOT NULL COMMENT '结束时间',
  status ENUM('draft', 'active', 'ended') DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 活动商品关联表
CREATE TABLE promotion_products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  promotion_id INT NOT NULL COMMENT '活动ID',
  product_id INT NOT NULL COMMENT '商品ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (promotion_id) REFERENCES promotions(id)
);
```

#### 4. 营销数据分析相关表
```sql
-- 用户行为日志表
CREATE TABLE user_behavior_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  action ENUM('view', 'click', 'add_cart', 'purchase', 'coupon_use') NOT NULL COMMENT '行为类型',
  target_type ENUM('product', 'coupon', 'promotion') COMMENT '目标类型',
  target_id INT COMMENT '目标ID',
  data JSON COMMENT '行为数据',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 营销效果统计表
CREATE TABLE marketing_stats (
  id INT PRIMARY KEY AUTO_INCREMENT,
  stat_date DATE NOT NULL COMMENT '统计日期',
  stat_type ENUM('coupon', 'points', 'promotion') NOT NULL COMMENT '统计类型',
  metric_name VARCHAR(50) NOT NULL COMMENT '指标名称',
  metric_value DECIMAL(15,2) NOT NULL COMMENT '指标值',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY idx_date_type (stat_date, stat_type, metric_name)
);
```

### API接口设计

#### 1. 优惠券管理API
```typescript
// 优惠券模板管理
POST /api/admin/coupon/templates - 创建优惠券模板
GET /api/admin/coupon/templates - 获取优惠券模板列表
PUT /api/admin/coupon/templates/:id - 更新优惠券模板
DELETE /api/admin/coupon/templates/:id - 删除优惠券模板

// 用户优惠券管理
POST /api/admin/coupon/grant - 批量发放优惠券
GET /api/admin/coupon/users/:userId - 获取用户优惠券列表
GET /api/admin/coupon/stats - 获取优惠券使用统计

// 用户端API
GET /api/user/coupons - 获取我的优惠券
POST /api/user/coupons/:id/use - 使用优惠券
```

#### 2. 积分系统API
```typescript
// 积分规则管理
GET /api/admin/points/rules - 获取积分规则
PUT /api/admin/points/rules - 更新积分规则

// 积分管理
GET /api/admin/points/users/:userId - 获取用户积分信息
GET /api/admin/points/logs - 获取积分流水列表
POST /api/admin/points/grant - 手动发放积分

// 用户端API
GET /api/user/points - 获取我的积分
GET /api/user/points/logs - 获取我的积分流水
POST /api/user/points/exchange - 积分兑换
```

#### 3. 促销活动API
```typescript
// 活动管理
POST /api/admin/promotions - 创建促销活动
GET /api/admin/promotions - 获取活动列表
PUT /api/admin/promotions/:id - 更新活动
DELETE /api/admin/promotions/:id - 删除活动
POST /api/admin/promotions/:id/products - 添加活动商品

// 用户端API
GET /api/user/promotions - 获取当前促销活动
GET /api/user/promotions/:id - 获取活动详情
```

#### 4. 营销数据分析API
```typescript
// 数据统计
GET /api/admin/analytics/overview - 获取营销概览
GET /api/admin/analytics/coupons - 获取优惠券分析
GET /api/admin/analytics/points - 获取积分分析
GET /api/admin/analytics/promotions - 获取活动分析
GET /api/admin/analytics/users - 获取用户画像

// 数据导出
POST /api/admin/analytics/export - 导出营销数据
```

### 前端界面设计

#### 1. CMS后台界面
```
营销管理
├── 优惠券管理
│   ├── 优惠券模板列表
│   ├── 创建优惠券模板
│   ├── 优惠券发放
│   └── 优惠券统计
├── 积分管理
│   ├── 积分规则设置
│   ├── 积分流水查询
│   └── 积分发放
├── 促销活动
│   ├── 活动列表
│   ├── 创建活动
│   └── 活动商品管理
└── 营销分析
    ├── 营销概览
    ├── 优惠券分析
    ├── 积分分析
    ├── 活动分析
    └── 用户画像
```

#### 2. 用户前台界面
```
我的营销
├── 我的优惠券
├── 我的积分
├── 积分明细
└── 积分兑换
```

### 安全考虑
1. **权限控制**：所有管理API需要管理员权限
2. **数据验证**：前后端双重数据验证
3. **防刷机制**：优惠券领取和积分获取需要防刷限制
4. **数据一致性**：使用数据库事务确保操作原子性
5. **缓存策略**：使用Redis缓存热点数据，提高性能

### 性能优化
1. **数据库索引**：为常用查询字段建立索引
2. **分页查询**：列表数据使用分页，避免一次性加载过多数据
3. **缓存策略**：优惠券模板、积分规则等配置数据使用Redis缓存
4. **异步处理**：批量发放优惠券、积分等操作使用异步任务

## 验收标准

### 优惠券管理
1. [ ] 管理员可以创建优惠券模板（满减、折扣）
2. [ ] 管理员可以设置优惠券使用规则
3. [ ] 管理员可以批量发放优惠券
4. [ ] 系统可以发送优惠券过期提醒
5. [ ] 管理员可以查看优惠券使用统计

### 积分系统
1. [ ] 用户消费可以获得积分
2. [ ] 用户可以使用积分抵扣现金
3. [ ] 系统可以查询积分余额
4. [ ] 积分有有效期设置
5. [ ] 系统有积分等级体系
6. [ ] 系统可以发送积分过期提醒

### 促销活动
1. [ ] 管理员可以创建限时折扣活动
2. [ ] 管理员可以创建满减活动
3. [ ] 管理员可以管理活动列表
4. [ ] 用户可以看到促销活动

### 营销数据分析
1. [ ] 系统可以统计用户行为数据
2. [ ] 系统可以生成营销效果报表
3. [ ] 系统可以导出数据
4. [ ] 系统可以分析ROI
5. [ ] 系统可以生成用户画像
6. [ ] 系统可以展示趋势分析

## 推进步骤

### 阶段1：基础架构搭建（2天）
1. 设计并创建数据库表结构
2. 搭建营销工具模块的基础架构
3. 实现基础的API接口框架
4. 创建前端路由和页面框架

### 阶段2：优惠券管理实现（3天）
1. 实现优惠券模板管理API
2. 实现用户优惠券管理API
3. 实现优惠券发放和核销逻辑
4. 实现CMS优惠券管理界面
5. 实现用户优惠券界面

### 阶段3：积分系统实现（3天）
1. 实现积分规则管理API
2. 实现用户积分管理API
3. 实现积分获取和消耗逻辑
4. 实现积分等级和有效期
5. 实现CMS积分管理界面
6. 实现用户积分界面

### 阶段4：促销活动实现（2天）
1. 实现促销活动管理API
2. 实现活动商品关联逻辑
3. 实现CMS活动管理界面
4. 实现用户活动展示界面

### 阶段5：营销数据分析实现（3天）
1. 实现用户行为日志收集
2. 实现数据统计和分析API
3. 实现数据导出功能
4. 实现CMS营销分析界面
5. 实现数据可视化图表

### 阶段6：测试和优化（2天）
1. 编写单元测试和集成测试
2. 进行功能验收测试
3. 性能优化和bug修复
4. 编写验收报告

## 风险评估
1. **技术风险**：多个子系统集成复杂度高
2. **数据风险**：营销数据量大，需要合理的分表分库策略
3. **性能风险**：促销活动期间并发量高，需要做好限流和缓存
4. **安全风险**：营销活动容易被刷，需要完善的防刷机制

## 依赖关系
1. 需要现有的用户系统支持
2. 需要现有的商品系统支持
3. 需要现有的订单系统支持
4. 需要现有的支付系统支持