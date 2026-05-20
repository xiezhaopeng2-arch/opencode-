# R3-003 搜索历史获取/删除接口缺失

## 问题描述
搜索历史服务（searchHistoryService）只有保存搜索历史的方法，缺少获取搜索历史列表和删除单条/全部搜索历史的方法。导致用户无法查看和管理自己的搜索历史。

## 复现步骤
1. 在商品搜索页进行搜索
2. 尝试查看搜索历史列表
3. 尝试删除某条搜索历史

## 证据
**文件位置**: `creative-mall-server/src/services/searchHistoryService.ts`

**当前代码**（仅15行）:
```typescript
export const searchHistoryService = {
  async saveSearchHistory(data: { userId: number; keyword: string }) {
    // 只实现了保存方法
  },
  // 缺少: getList, delete, clearAll 等方法
};
```

**缺失的方法**:
1. `getList(userId)` - 获取用户的搜索历史列表
2. `delete(userId, historyId)` - 删除单条搜索历史
3. `clearAll(userId)` - 清除用户所有搜索历史

## 问题级别
Medium

## 建议分配
Agent-Blue-3（3天修复）

## 修复建议
1. 在SearchHistoryService中添加获取搜索历史列表方法
2. 添加删除单条搜索历史方法
3. 添加清除所有搜索历史方法
4. 对应创建前端API调用接口
