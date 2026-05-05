---
doc_type: feature-design
title: 后端SKU编辑功能 - 商户可编辑商品或增加商品时添加SKU
status: approved
tags: [sku, product-management, backend, api, cms, prisma]
created: 2026-04-27
---

# 功能设计：后端SKU编辑功能

## 需求摘要
商户需要在CMS后台编辑商品或增加商品时，能够添加和编辑商品的SKU（库存量单位）。每个商品可以有多个SKU，每个SKU有不同的规格属性、价格和库存。

## 设计方案

### 1. 技术架构
基于现有系统扩展，采用以下技术栈：
- **后端**：Node.js + Koa + Prisma
- **前端**：Vue3 + Element Plus
- **数据库**：MySQL + Prisma ORM

### 2. API设计

#### 2.1 扩展现有商品API
**文件**：`creative-mall-server/src/routes/adminProducts.ts`
保持现有路由结构，扩展请求/响应数据格式。

**创建商品API扩展**：
```
POST /api/admin/products
请求体包含skus数组：
{
  name: string,
  categoryId: number,
  price: number,
  salePrice: number,
  stock: number,
  images: string,
  content?: string,
  tags?: string,
  status: number,
  skus: [
    {
      name: string,
      price: number,
      stock: number,
      skuCode?: string,
      image?: string,
      attributes: { "颜色": "红色", "尺寸": "L" }
    }
  ]
}
```

**更新商品API扩展**：
```
PUT /api/admin/products/:id
请求体包含skus数组，支持：
- 新增SKU（无id字段）
- 更新SKU（有id字段）
- 删除SKU（通过对比现有SKU实现）
```

#### 2.2 独立SKU API（可选）
如果需要单独管理SKU，可添加：
```
GET /api/admin/products/:productId/skus
POST /api/admin/products/:productId/skus
PUT /api/admin/products/:productId/skus/:skuId
DELETE /api/admin/products/:productId/skus/:skuId
```

### 3. 数据库扩展
**表结构**：ProductSku表已存在，无需修改。
```prisma
model ProductSku {
  id         Int      @id @default(autoincrement())
  productId  Int
  name       String
  price      Float
  stock      Int      @default(0)
  skuCode    String?
  image      String?
  attributes String?  // JSON: {"颜色": "红色", "尺寸": "L"}
  status     Int      @default(1)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  
  product    Product  @relation(fields: [productId], references: [id])
}
```

### 4. 后端服务层设计

#### 4.1 ProductService扩展
**文件**：`creative-mall-server/src/services/productService.ts`

**create方法扩展**：
```typescript
async create(data: CreateProductWithSkus) {
  return prisma.product.create({
    data: {
      name: data.name,
      categoryId: data.categoryId,
      // ... 其他商品字段
      skus: {
        create: data.skus?.map(sku => ({
          name: sku.name,
          price: sku.price,
          stock: sku.stock,
          skuCode: sku.skuCode || null,
          image: sku.image || null,
          attributes: sku.attributes ? JSON.stringify(sku.attributes) : null,
          status: 1,
        })) || []
      }
    },
    include: {
      skus: true,
    }
  });
}
```

**update方法扩展**：
```typescript
async update(id: number, data: UpdateProductWithSkus) {
  // 1. 更新商品基本信息
  const product = await prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      categoryId: data.categoryId,
      // ... 其他商品字段
    }
  });
  
  // 2. 处理SKU
  if (data.skus) {
    await this.updateProductSkus(id, data.skus);
  }
  
  return product;
}

private async updateProductSkus(productId: number, skuData: SkuInput[]) {
  // 获取现有SKU
  const existingSkus = await prisma.productSku.findMany({
    where: { productId }
  });
  
  // 处理每个SKU
  for (const skuInput of skuData) {
    if (skuInput.id) {
      // 更新现有SKU
      await prisma.productSku.update({
        where: { id: skuInput.id },
        data: {
          name: skuInput.name,
          price: skuInput.price,
          stock: skuInput.stock,
          // ... 其他字段
        }
      });
    } else {
      // 创建新SKU
      await prisma.productSku.create({
        data: {
          productId,
          name: skuInput.name,
          price: skuInput.price,
          stock: skuInput.stock,
          // ... 其他字段
        }
      });
    }
  }
  
  // 删除未在skuData中出现的SKU
  const skuIds = skuData.filter(s => s.id).map(s => s.id);
  const toDelete = existingSkus.filter(es => !skuIds.includes(es.id));
  if (toDelete.length > 0) {
    await prisma.productSku.deleteMany({
      where: { id: { in: toDelete.map(s => s.id) } }
    });
  }
}
```

### 5. 前端界面设计

#### 5.1 商品编辑页面扩展
**文件**：`creative-mall-cms/src/views/product/edit.vue`

**添加SKU管理区域**：
```vue
<!-- SKU管理标签页 -->
<el-tabs v-model="activeTab">
  <el-tab-pane label="基本信息" name="basic">
    <!-- 现有商品表单 -->
  </el-tab-pane>
  
  <el-tab-pane label="规格SKU" name="sku">
    <div class="sku-management">
      <div class="sku-header">
        <el-button type="primary" @click="addSku">添加SKU</el-button>
        <el-button @click="generateSkusFromSpecs" v-if="specs.length > 0">
          根据规格自动生成
        </el-button>
      </div>
      
      <el-table :data="form.skus" border>
        <el-table-column label="SKU名称" prop="name">
          <template #default="{ row }">
            <el-input v-model="row.name" placeholder="SKU名称" />
          </template>
        </el-table-column>
        
        <el-table-column label="价格" prop="price">
          <template #default="{ row }">
            <el-input-number v-model="row.price" :min="0" />
          </template>
        </el-table-column>
        
        <el-table-column label="库存" prop="stock">
          <template #default="{ row }">
            <el-input-number v-model="row.stock" :min="0" />
          </template>
        </el-table-column>
        
        <el-table-column label="规格属性" prop="attributes">
          <template #default="{ row, $index }">
            <div v-for="(value, key) in row.attributes" :key="key">
              <el-input v-model="row.attributes[key]" :placeholder="key" />
            </div>
            <el-button size="small" @click="addAttribute($index)">+</el-button>
          </template>
        </el-table-column>
        
        <el-table-column label="操作">
          <template #default="{ $index }">
            <el-button type="danger" size="small" @click="removeSku($index)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-tab-pane>
</el-tabs>
```

**规格管理组件**（可选）：
```vue
<!-- 规格管理 -->
<el-card class="spec-card">
  <template #header>
    <span>商品规格</span>
  </template>
  
  <div v-for="(spec, index) in specs" :key="index" class="spec-item">
    <el-input v-model="spec.name" placeholder="规格名称（如颜色）" />
    <el-select v-model="spec.values" multiple placeholder="规格值">
      <el-option v-for="value in spec.values" :key="value" :label="value" :value="value" />
    </el-select>
    <el-button type="danger" @click="removeSpec(index)">删除</el-button>
  </div>
  
  <el-button @click="addSpec">添加规格</el-button>
</el-card>
```

### 6. 数据模型设计

#### 6.1 TypeScript接口定义
**文件**：`creative-mall-cms/src/api/modules/product.ts`

```typescript
export interface ProductSku {
  id?: number;
  name: string;
  price: number;
  stock: number;
  skuCode?: string;
  image?: string;
  attributes: Record<string, string>; // {"颜色": "红色", "尺寸": "L"}
  status?: number;
}

export interface ProductWithSkus extends Product {
  skus: ProductSku[];
}

export interface CreateProductRequest {
  name: string;
  categoryId: number;
  price: number;
  salePrice: number;
  stock?: number;
  images: string;
  content?: string;
  tags?: string;
  status: number;
  skus?: ProductSku[];
}

export interface UpdateProductRequest extends CreateProductRequest {
  id: number;
}
```

### 7. 验收标准

#### 7.1 功能验收
1. **创建商品**：商户可以在创建商品时添加多个SKU
2. **编辑商品**：商户可以编辑商品时增删改SKU
3. **SKU属性**：每个SKU可以有不同的规格属性（JSON格式）
4. **库存管理**：每个SKU可以有独立的库存数量
5. **价格管理**：每个SKU可以有独立的价格
6. **数据保存**：SKU数据正确保存到数据库
7. **数据加载**：编辑商品时正确加载现有SKU数据

#### 7.2 界面验收
1. **SKU表格**：商品编辑页面显示SKU管理表格
2. **动态添加**：可以动态添加新的SKU行
3. **删除功能**：可以删除不需要的SKU
4. **属性编辑**：可以编辑每个SKU的规格属性
5. **表单验证**：基本表单验证（必填字段、数字范围）

#### 7.3 API验收
1. **创建商品**：POST /api/admin/products 支持skus数组
2. **更新商品**：PUT /api/admin/products/:id 支持skus数组
3. **获取商品**：GET /api/admin/products/:id 返回包含skus数据
4. **数据格式**：API请求/响应格式符合设计规范

### 8. 风险评估

#### 8.1 技术风险
1. **数据一致性**：商品和SKU的事务处理
2. **性能影响**：大量SKU时的性能问题
3. **向后兼容**：不影响现有功能

#### 8.2 业务风险
1. **数据迁移**：现有商品可能没有SKU数据
2. **用户培训**：商户需要学习新的SKU管理界面
3. **数据验证**：规格属性输入的灵活性和验证

### 9. 实现步骤

#### 阶段1：后端API扩展
1. 扩展ProductService的create/update方法
2. 添加TypeScript接口定义
3. 测试API功能

#### 阶段2：前端界面开发
1. 扩展商品编辑页面
2. 添加SKU管理表格
3. 实现动态添加/删除功能

#### 阶段3：集成测试
1. 前后端联调测试
2. 数据验证测试
3. 用户体验优化

## 测试设计

### 单元测试
1. **ProductService测试**：create/update方法包含SKU处理
2. **数据验证测试**：SKU数据格式验证
3. **API接口测试**：商品创建/更新API

### 集成测试
1. **完整流程测试**：创建商品+SKU → 编辑商品+SKU → 删除SKU
2. **数据一致性测试**：商品和SKU的关联关系
3. **错误处理测试**：无效SKU数据处理

### 用户验收测试
1. **商户操作测试**：真实商户操作流程
2. **边界条件测试**：大量SKU、特殊字符等
3. **性能测试**：大量SKU时的界面响应

## 后续优化
1. **规格模板**：预设常用规格组合
2. **批量操作**：批量导入/导出SKU
3. **智能生成**：根据规格自动生成SKU组合
4. **库存预警**：SKU库存预警功能