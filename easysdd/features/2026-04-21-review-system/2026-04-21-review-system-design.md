---
doc_type: feature-design
title: 广西规划馆文创商城评论系统
version: 1.0
created: 2026-04-21
status: draft
---

## 需求摘要

基于PRD文档（PD-007评价模块）和brainstorm结论，实现商品评论系统的基础功能：

1. **评分系统**：1-5星评分，显示平均分和评分分布
2. **图片上传**：每条评论最多3张图片，支持JPG/PNG格式，单张大小不超过2MB
3. **评论内容**：文字评论最多500字，支持表情符号
4. **评论排序**：默认按时间倒序（最新在前），可选按评分排序
5. **评论统计**：显示总评价数、平均分、好评率（4-5星为好评）

## 技术约束

- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa/Express + MySQL + Redis
- CMS：Vue3 + Element Plus
- 数据库：Prisma ORM
- 文件存储：需要设计图片上传方案

## 设计方案

### 1. 数据库设计

#### 1.1 Review 模型（评论主表）

```prisma
model Review {
  id          Int       @id @default(autoincrement())
  productId   Int       // 商品ID
  userId      Int       // 用户ID
  orderId     Int?      // 订单ID（可选，用于关联购买记录）
  rating      Int       // 评分 1-5
  content     String?   // 评论内容（最多500字）
  isAnonymous Boolean   @default(false) // 是否匿名评论
  status      Int       @default(1) // 1正常 0隐藏 1待审核
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  product     Product   @relation(fields: [productId], references: [id])
  user        User      @relation(fields: [userId], references: [id])
  images      ReviewImage[]
  
  @@index([productId, createdAt])
  @@index([userId, createdAt])
  @@index([rating])
  @@index([status])
}
```

#### 1.2 ReviewImage 模型（评论图片表）

```prisma
model ReviewImage {
  id        Int      @id @default(autoincrement())
  reviewId  Int      // 评论ID
  url       String   // 图片URL
  sort      Int      @default(0) // 排序
  createdAt DateTime @default(now())
  
  review    Review   @relation(fields: [reviewId], references: [id], onDelete: Cascade)
  
  @@index([reviewId])
}
```

#### 1.3 数据库变更说明

1. **新增表**：Review、ReviewImage
2. **修改表**：
   - Product表：添加 `reviewCount`（评论数）、`averageRating`（平均分）、`goodRate`（好评率）字段
   - User表：无需修改，已有关联关系

### 2. API接口设计

#### 2.1 评论提交接口

**POST** `/api/reviews`

**请求体**：
```typescript
interface CreateReviewRequest {
  productId: number;    // 商品ID
  orderId?: number;     // 订单ID（可选）
  rating: number;       // 评分 1-5
  content?: string;     // 评论内容（最多500字）
  isAnonymous?: boolean; // 是否匿名
  images?: string[];    // 图片URL数组（最多3张）
}
```

**响应**：
```typescript
interface CreateReviewResponse {
  success: boolean;
  data: {
    id: number;
    productId: number;
    userId: number;
    rating: number;
    content: string;
    images: string[];
    createdAt: string;
  };
  message?: string;
}
```

#### 2.2 商品评论列表接口

**GET** `/api/products/:productId/reviews`

**查询参数**：
```typescript
interface GetProductReviewsQuery {
  page?: number;        // 页码，默认1
  pageSize?: number;    // 每页数量，默认10
  sortBy?: 'newest' | 'rating' | 'oldest'; // 排序方式
  hasImage?: boolean;   // 是否只看有图评论
  rating?: number;      // 按评分筛选
}
```

**响应**：
```typescript
interface GetProductReviewsResponse {
  success: boolean;
  data: {
    list: Array<{
      id: number;
      userId: number;
      user: {
        nickname: string;
        avatar: string;
      };
      rating: number;
      content: string;
      images: string[];
      isAnonymous: boolean;
      createdAt: string;
    }>;
    pagination: {
      page: number;
      pageSize: number;
      total: number;
    };
    statistics: {
      total: number;
      averageRating: number;
      goodRate: number;
      ratingDistribution: {
        '5': number;
        '4': number;
        '3': number;
        '2': number;
        '1': number;
      };
    };
  };
}
```

#### 2.3 用户评论列表接口

**GET** `/api/users/:userId/reviews`

**查询参数**：
```typescript
interface GetUserReviewsQuery {
  page?: number;
  pageSize?: number;
}
```

**响应**：
```typescript
interface GetUserReviewsResponse {
  success: boolean;
  data: {
    list: Array<{
      id: number;
      productId: number;
      product: {
        name: string;
        image: string;
        price: number;
      };
      rating: number;
      content: string;
      images: string[];
      createdAt: string;
    }>;
    pagination: {
      page: number;
      pageSize: number;
      total: number;
    };
  };
}
```

#### 2.4 评论详情接口

**GET** `/api/reviews/:id`

**响应**：
```typescript
interface GetReviewDetailResponse {
  success: boolean;
  data: {
    id: number;
    productId: number;
    userId: number;
    user: {
      nickname: string;
      avatar: string;
    };
    rating: number;
    content: string;
    images: string[];
    isAnonymous: boolean;
    createdAt: string;
    product: {
      name: string;
      image: string;
      price: number;
    };
  };
}
```

#### 2.5 图片上传接口

**POST** `/api/upload/review-images`

**请求**：multipart/form-data

**响应**：
```typescript
interface UploadReviewImagesResponse {
  success: boolean;
  data: {
    urls: string[];
  };
  message?: string;
}
```

### 3. 前端组件设计

#### 3.1 评论列表组件（ReviewList）

**功能**：
- 展示评论列表
- 支持筛选（全部/有图/追评）
- 支持排序（最新/评分）
- 显示评分统计

**组件结构**：
```
ReviewList
├── ReviewStats (评分统计)
├── ReviewFilter (筛选标签)
├── ReviewItem (评论项)
│   ├── UserInfo (用户信息)
│   ├── Rating (评分)
│   ├── Content (评论内容)
│   ├── Images (图片展示)
│   └── Time (时间)
└── LoadMore (加载更多)
```

#### 3.2 评论提交组件（ReviewForm）

**功能**：
- 评分选择（1-5星）
- 文字输入（最多500字）
- 图片上传（最多3张）
- 提交评论

**组件结构**：
```
ReviewForm
├── RatingInput (评分输入)
├── ContentInput (内容输入)
├── ImageUpload (图片上传)
└── SubmitButton (提交按钮)
```

#### 3.3 评分统计组件（ReviewStats）

**功能**：
- 显示总评价数
- 显示平均分
- 显示评分分布（5星占比、4星占比等）
- 显示好评率

### 4. CMS管理功能设计

#### 4.1 评论管理模块

**功能**：
- 评论列表展示
- 评论搜索（按商品、用户、内容）
- 评论状态管理（正常/隐藏）
- 评论删除

**页面结构**：
```
ReviewManagement
├── SearchBar (搜索栏)
├── FilterBar (筛选栏)
├── ReviewTable (评论表格)
│   ├── ID
│   ├── 商品信息
│   ├── 用户信息
│   ├── 评分
│   ├── 内容
│   ├── 状态
│   ├── 时间
│   └── 操作
└── Pagination (分页)
```

### 5. 文件上传方案

#### 5.1 图片上传流程

1. 前端选择图片
2. 前端压缩图片（可选）
3. 上传到服务器临时目录
4. 服务器处理图片（压缩、水印等）
5. 移动到正式存储目录
6. 返回图片URL

#### 5.2 存储方案

- **开发环境**：本地文件系统
- **生产环境**：对象存储（如阿里云OSS、腾讯云COS）

### 6. 性能优化方案

#### 6.1 数据库优化

1. **索引优化**：
   - `productId + createdAt` 复合索引
   - `userId + createdAt` 复合索引
   - `rating` 单列索引

2. **缓存策略**：
   - 商品评论统计缓存（Redis）
   - 热门商品评论列表缓存

#### 6.2 前端优化

1. **图片懒加载**：评论图片懒加载
2. **分页加载**：评论列表分页加载
3. **骨架屏**：评论加载时显示骨架屏

## 验收标准

### 功能验收

1. **评论提交**：
   - [ ] 用户可以选择1-5星评分
   - [ ] 用户可以输入文字评论（最多500字）
   - [ ] 用户可以上传最多3张图片
   - [ ] 评论提交成功后显示成功提示

2. **评论查看**：
   - [ ] 商品详情页显示评论列表
   - [ ] 显示评分统计（总评价数、平均分、好评率）
   - [ ] 支持筛选（全部/有图）
   - [ ] 支持排序（最新/评分）

3. **评论管理**：
   - [ ] CMS可以查看所有评论
   - [ ] CMS可以搜索评论
   - [ ] CMS可以隐藏/删除评论

### 性能验收

1. **响应时间**：
   - 评论列表加载时间 < 2秒
   - 评论提交响应时间 < 1秒
   - 图片上传时间 < 5秒（3张图片）

2. **并发能力**：
   - 支持100+用户同时提交评论
   - 支持1000+用户同时查看评论

### 安全验收

1. **输入验证**：
   - 评论内容长度限制
   - 图片大小和格式限制
   - 评分范围验证

2. **权限控制**：
   - 只有登录用户可以提交评论
   - 只有评论作者可以删除自己的评论
   - 管理员可以管理所有评论

## 推进步骤

1. **数据库迁移**：添加Review和ReviewImage模型
2. **后端API开发**：实现评论相关API接口
3. **前端组件开发**：开发评论相关组件
4. **CMS管理开发**：开发评论管理功能
5. **集成测试**：测试完整流程
6. **性能优化**：优化性能和用户体验

## 风险与依赖

### 风险

1. **图片存储**：需要确定图片存储方案
2. **性能压力**：大量评论可能影响性能
3. **内容安全**：需要防止恶意评论

### 依赖

1. **用户系统**：依赖现有用户系统
2. **商品系统**：依赖现有商品系统
3. **订单系统**：可选依赖订单系统（关联购买记录）
4. **文件上传**：需要文件上传服务

## 测试计划

### 单元测试

1. **数据库模型测试**：
   - Review模型CRUD操作
   - ReviewImage模型CRUD操作
   - 数据关联测试

2. **API接口测试**：
   - 评论提交接口测试
   - 评论列表接口测试
   - 图片上传接口测试

### 集成测试

1. **前端集成测试**：
   - 评论提交流程测试
   - 评论查看流程测试
   - 评论筛选排序测试

2. **CMS集成测试**：
   - 评论管理功能测试
   - 评论搜索功能测试

### 性能测试

1. **负载测试**：
   - 100用户同时提交评论
   - 1000用户同时查看评论

2. **压力测试**：
   - 大量评论数据下的性能表现
   - 图片上传并发测试

---

**设计完成时间**：2026-04-21
**设计状态**：待用户review
**下一步**：用户确认后进入实现阶段