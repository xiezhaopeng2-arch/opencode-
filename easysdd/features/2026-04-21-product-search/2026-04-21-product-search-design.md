---
doc_type: design
slug: product-search
date: 2026-04-21
status: approved
---

# 商品搜索功能设计方案

## 需求摘要
用户无法在商城中搜索商品。核心行为是在搜索页面输入关键词后看到商品列表。明确的"不做什么"：不支持语音搜索或图片搜索。

## 设计方案

### 后端API接口
1. 商品搜索接口
   - GET /api/products/search
   - 查询参数：keyword (必填, 字符串), page (可选, 默认1), pageSize (可选, 默认10)
   - 返回：
     {
       code: 0,
       data: {
         list: [Product], // 商品对象数组，包含id, name, subtitle, price, salePrice, images等字段
         total: number,   // 符合条件的商品总数
         page: number,
         pageSize: number
       },
       msg: 'success'
     }
   - 搜索逻辑：keyword将匹配商品name、subtitle和tags字段（使用LIKE '%keyword%'）

2. 搜索历史记录接口（如果用户已登录）
   - POST /api/search-history
   - 请求体：{ keyword: string }
   - 返回：{ code: 0, msg: 'success' }
   - 仅在用户已登录时调用，将搜索关键词关联到当前用户ID

### 数据库模型
- 使用现有Product模型进行商品搜索，无需修改
- 使用现有SearchHistory模型记录用户搜索历史（已存在）：
  - id (Int, @id, @default(autoincrement()))
  - userId (Int)
  - keyword (String)
  - createdAt (DateTime, @default(now()))
  - user (User) @relation(fields: [userId], references: [id])
  - @@index([userId])

### 前端界面交互
1. 搜索页面（pages/search/index.vue）
   - 页面布局：
     * 顶部：固定搜索栏，包含输入框和搜索按钮
     * 中部：商品列表展示区（使用uni-app的scroll-view或swiper）
     * 底部：分页器（显示当前页码、总页数，支持跳转）
   - 搜索栏：
     * 输入框：支持手动输入关键词，带清空按钮
     * 搜索按钮：点击触发搜索，支持回车键触发
   - 商品列表项：
     * 显示商品主图、名称、副标题、价格（原价和售价）、销量
     * 点击商品项跳转到商品详情页
   - 交互流程：
     1. 用户进入搜索页面，搜索栏自动获取焦点
     2. 用户输入关键词后点击搜索按钮或按下回车
     3. 前端显示加载中状态，调用后端搜索API
     4. 搜索成功后隐藏加载中状态，展示商品列表和分页信息
     5. 用户可点击分页器切换页码，重复步骤3-4
     6. 若搜索结果为空，展示“未找到相关商品”的友好提示
     7. 若用户已登录，搜索完成后调用后端记录搜索历史API
   - 附加功能：
     * 在首页(App.vue)或导航栏添加搜索图标，点击跳转到搜索页面
     * 搜索结果页面支持下拉刷新（可选）

### 安全考虑
1. 防止SQL注入：后端使用参数化查询或ORM的安全方法进行LIKE查询
2. 频率限制：搜索API添加简单的防刷机制（如同一IP 1分钟内最多30次搜索）
3. 关键词过滤：前端和后端均做基本的关键词长度和字符过滤（如长度限制在2-50字符，过滤特殊字符防止XSS）

## 验收标准
1. 用户可以在搜索页面输入关键词并点击搜索按钮后看到相关商品列表
2. 搜索结果支持分页显示，每页显示10条（可配置）
3. 搜索关键词能够匹配商品名称、副标题或标签字段
4. 登录用户的搜索历史会被正确记录到SearchHistory表
5. 搜索无结果时显示友好的“未找到相关商品”提示
6. 搜索功能不支持语音或图片搜索（符合不做什么的要求）
7. 搜索响应时间在正常网络条件下应小于2秒
8. 搜索接口能够正确处理特殊字符和空格关键词
9. 分页功能能够正确显示总页数和当前页码
10. 搜索结果按相关性排序（简单实现：按匹配度或更新时间排序）

## 推进步骤
1. 后端：创建搜索API路由和控制器（在routes/product.ts中添加/search路径）
2. 后端：实现搜索服务逻辑（在services/productService.ts中添加searchProducts方法）
3. 后端：（如果需要）创建搜索历史API路由和控制器（在routes/searchHistory.ts中添加路径）
4. 前端：创建搜索页面（pages/search/index.vue）及相关组件
5. 前端：实现搜索表单提交、调用搜索API、展示结果和分页逻辑
6. 前端：在App.vue或header组件中添加搜索入口（搜索图标）
7. 前端：实现搜索历史记录调用（在搜索成功后调用后端API）
8. 后端：编写搜索API的单元测试和集成测试
9. 前端：进行功能验收测试（包括正常搜索、空结果、分页、历史记录等场景）
10. 部署到测试环境进行验证
11. 上线到生产环境