// 应用全局状态管理

import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 状态
  const loading = ref(false)
  const systemInfo = ref<UniApp.GetSystemInfoSyncRes | null>(null)
  const isReady = ref(false)
  
  // 初始化应用
  const init = async () => {
    try {
      // 获取系统信息
      systemInfo.value = uni.getSystemInfoSync()
      
      isReady.value = true
    } catch (error) {
      console.error('App init error:', error)
    }
  }
  
  // 显示加载
  const showLoading = (title = '加载中...') => {
    loading.value = true
    uni.showLoading({ title, mask: true })
  }
  
  // 隐藏加载
  const hideLoading = () => {
    loading.value = false
    uni.hideLoading()
  }
  
  // 显示提示
  const showToast = (title: string, icon: 'success' | 'error' | 'none' = 'none') => {
    uni.showToast({
      title,
      icon,
      duration: 2000
    })
  }
  
  // 显示确认框
  const showConfirm = (content: string, title = '提示') => {
    return new Promise<boolean>((resolve) => {
      uni.showModal({
        title,
        content,
        success: (res) => {
          resolve(res.confirm)
        },
        fail: () => {
          resolve(false)
        }
      })
    })
  }
  
  return {
    loading,
    systemInfo,
    isReady,
    init,
    showLoading,
    hideLoading,
    showToast,
    showConfirm
  }
})
