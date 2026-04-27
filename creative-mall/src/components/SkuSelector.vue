<template>
  <view class="sku-popup">
    <view class="sku-header">
      <text class="sku-title">选择规格</text>
      <text class="sku-close" @click="onClose">×</text>
    </view>
    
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
    
    <view class="sku-footer">
      <button class="sku-confirm" @click="onConfirm" :disabled="!isComplete">确定</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { ref, reactive, watch, computed } from 'vue'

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
  (e: 'confirm', value: Record<string, string | number>): void
  (e: 'close'): void
}>()

const isComplete = computed(() => {
  return props.skuGroups.every(group => selectedOptions[group.id])
})

const onConfirm = () => {
  if (isComplete.value) {
    emit('confirm', { ...selectedOptions })
  }
}

const onClose = () => {
  emit('close')
}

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
.sku-popup {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: $radius-lg $radius-lg 0 0;
  padding: $spacing-base;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.1);
  z-index: 1000;
  
  .sku-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: $spacing-base;
    
    .sku-title {
      font-size: $font-size-lg;
      font-weight: bold;
      color: $text-color;
    }
    
    .sku-close {
      font-size: 48rpx;
      color: $text-color-secondary;
      padding: $spacing-xs;
    }
  }
  
  .sku-selector {
    max-height: 60vh;
    overflow-y: auto;
    margin-bottom: $spacing-base;
    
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
          min-width: 120rpx;
          text-align: center;
          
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
  
  .sku-footer {
    padding-top: $spacing-base;
    border-top: 1rpx solid $border-color;
    
    .sku-confirm {
      width: 100%;
      height: 88rpx;
      line-height: 88rpx;
      text-align: center;
      background: $primary-color;
      color: #fff;
      font-size: $font-size-lg;
      border-radius: $radius-lg;
      border: none;
      
      &:disabled {
        background: $border-color;
        color: $text-color-secondary;
      }
    }
  }
}
</style>
