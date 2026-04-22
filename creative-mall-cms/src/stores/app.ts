import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 侧边栏折叠状态
  const isCollapsed = ref(false)

  // 设备类型
  const device = ref<'desktop' | 'mobile'>('desktop')

  // 切换侧边栏
  function toggleSidebar() {
    isCollapsed.value = !isCollapsed.value
  }

  // 设置设备类型
  function setDevice(newDevice: 'desktop' | 'mobile') {
    device.value = newDevice
  }

  return {
    isCollapsed,
    device,
    toggleSidebar,
    setDevice,
  }
})
