<template>
  <div class="table-header">
    <div class="header-left">
      <slot name="left" />
    </div>
    <div class="header-right">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup lang="ts">
// 表格头部组件，用于放置搜索表单和操作按钮
</script>

<style scoped lang="scss">
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;

  .header-left {
    flex: 1;
  }

  .header-right {
    margin-left: 20px;
  }
}
</style>
