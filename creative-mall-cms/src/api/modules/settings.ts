import request from '../request'

export interface SettingsData {
  [key: string]: any
}

export interface AllSettings {
  base: SettingsData
  freight: SettingsData
  payment: SettingsData
  [group: string]: SettingsData
}

// 获取所有设置
export const getAllSettings = () => {
  return request.get<AllSettings>('/api/settings/all')
}

// 获取指定分组设置
export const getSettingsByGroup = (group: string) => {
  return request.get<SettingsData>(`/api/settings/${group}`)
}

// 批量保存指定分组设置
export const saveSettings = (group: string, data: SettingsData) => {
  return request.put(`/api/settings/${group}`, data)
}
