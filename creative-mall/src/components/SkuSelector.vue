<template>
  <view class="sku-selector">
    <view class="sku-group" v-for="(group, index) in skuGroups" :key="index">
      <text class="group-name">{{ group.name }}</text>
      <view class="sku-options">
        <view
          v-for="option in group.options"
          :key="option.id"
          class="sku-option"
          :class="{ active: selectedOptions[group.id] === option.id, disabled: option.disabled }"
          @click="onSelectOption(group.id, option.id)"
        >
          {{ option.name }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { ref, reactive, watch } from 'vue'

interface SkuOption {
  id: string | number
  name: string
  disabled?: boolean
}

interface SkuGroup {
  id: string | number
  name: string
  options: SkuOption[]
}

const props = defineProps({
  skuGroups: {
    type: Array as PropType<SkuGroup[]>,
    default: () => []
  },
  modelValue: {
    type: Object as PropType<Record<string, string | number>>,
    default: () => ({})
  }
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: Record<string, string | number>): void
  (e: 'change', value: Record<string, string | number>): void
}>()

const selectedOptions = reactive<Record<string, string | number>>({})

watch(
  () => props.modelValue,
  (val) => {
    Object.assign(selectedOptions, val)
  },
  { immediate: true, deep: true }
)

const onSelectOption = (groupId: string | number, optionId: string | number) => {
  selectedOptions[groupId] = optionId
  emit('update:modelValue', { ...selectedOptions })
  emit('change', { ...selectedOptions })
}
</script>

<style lang="scss" scoped>
.sku-selector {
  .sku-group {
    margin-bottom: $spacing-base;
    
    .group-name {
      font-size: $font-size-base;
      color: $text-color;
      margin-bottom: $spacing-sm;
      display: block;
    }
    
    .sku-options {
      display: flex;
      flex-wrap: wrap;
      gap: $spacing-sm;
      
      .sku-option {
        padding: $spacing-xs $spacing-base;
        border: 1rpx solid $border-color;
        border-radius: $radius-sm;
        font-size: $font-size-sm;
        color: $text-color;
        
        &.active {
          border-color: $primary-color;
          color: $primary-color;
          background-color: rgba($primary-color, 0.1);
        }
        
        &.disabled {
          opacity: 0.5;
          pointer-events: none;
        }
      }
    }
  }
}
</style>
