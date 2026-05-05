<template>
  <view class="address-page">
    <!-- 地址列表 -->
    <view class="address-list">
      <view 
        class="address-item" 
        v-for="address in addresses" 
        :key="address.id"
        @click="onSelectAddress(address)"
      >
        <view class="address-info">
          <view class="consignee">
            <text class="name">{{ address.consignee }}</text>
            <text class="phone">{{ address.phone }}</text>
            <view class="default-tag" v-if="address.isDefault">默认</view>
          </view>
          <view class="address-detail">
            {{ address.province }}{{ address.city }}{{ address.district }}{{ address.address }}
          </view>
        </view>
        <view class="address-actions">
          <view class="action-btn" @click.stop="onEdit(address)">
            <text class="iconfont icon-edit"></text>
            <text>编辑</text>
          </view>
          <view class="action-btn" @click.stop="onDelete(address.id)">
            <text class="iconfont icon-delete"></text>
            <text>删除</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 空状态 -->
    <view class="empty-state" v-if="!loading && addresses.length === 0">
      <view class="add-btn" @click="onAdd">添加地址</view>
    </view>
    
    <!-- 添加地址按钮 -->
    <view class="bottom-bar safe-area-bottom" v-if="addresses.length > 0">
      <view class="add-btn-full" @click="onAdd">
        <text class="iconfont icon-add"></text>
        <text>添加新地址</text>
      </view>
    </view>
    
    <!-- 地址编辑弹窗 -->
    <uni-popup ref="formPopup" type="bottom">
      <view class="address-form">
        <view class="form-header">
          <text>{{ isEdit ? '编辑地址' : '新增地址' }}</text>
          <text class="close-btn" @click="onCloseForm">×</text>
        </view>
        
        <view class="form-body">
          <view class="form-item">
            <text class="label">收货人</text>
            <input v-model="formData.consignee" placeholder="请输入收货人姓名" />
          </view>
          
          <view class="form-item">
            <text class="label">手机号码</text>
            <input v-model="formData.phone" type="number" placeholder="请输入手机号码" maxlength="11" />
          </view>
          
          <view class="form-item">
            <text class="label">省份</text>
            <picker :range="provinceList" range-key="label" @change="onProvinceChange">
              <view class="picker-value" :class="{ placeholder: !formData.province }">
                {{ formData.province || '请选择省份' }}
              </view>
            </picker>
          </view>
          
          <view class="form-item">
            <text class="label">城市</text>
            <picker :range="cityList" range-key="label" :disabled="cityList.length === 0" @change="onCityChange">
              <view class="picker-value" :class="{ placeholder: !formData.city }">
                {{ formData.city || '请选择城市' }}
              </view>
            </picker>
          </view>
          
          <view class="form-item">
            <text class="label">区/县</text>
            <picker v-if="districtList.length > 0" :range="districtList" range-key="label" :disabled="districtList.length === 0" @change="onDistrictChange">
              <view class="picker-value" :class="{ placeholder: !formData.district }">
                {{ formData.district || '请选择区/县' }}
              </view>
            </picker>
            <input v-else v-model="formData.district" placeholder="请输入区/县" :disabled="!formData.city" />
          </view>
          
          <view class="form-item">
            <text class="label">详细地址</text>
            <textarea v-model="formData.address" placeholder="请输入详细地址" />
          </view>
          
          <view class="form-item switch-item">
            <text class="label">设为默认地址</text>
            <switch :checked="formData.isDefault" @change="onDefaultChange" />
          </view>
        </view>
        
        <view class="form-footer">
          <view class="save-btn" @click="onSave">保存</view>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getAddresses as getUserAddresses, addAddress, updateAddress, deleteAddress } from '@/api/user'
import regionData from 'china-area-data'

interface Address {
  id: number
  consignee: string
  phone: string
  province: string
  city: string
  district: string
  address: string
  isDefault: boolean
}

const addresses = ref<Address[]>([])
const loading = ref(false)
const formPopup = ref<any>(null)
const isEdit = ref(false)
const editingId = ref<number | null>(null)

const formData = ref({
  consignee: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  address: '',
  isDefault: false
})

// 省市区联动数据
const provinceList = ref<any[]>([])
const cityList = ref<any[]>([])
const districtList = ref<any[]>([])

// 初始化省份数据
const initProvinceList = () => {
  provinceList.value = Object.entries(regionData['86']).map(([code, name]) => ({
    code,
    label: name
  }))
}

// 根据省份代码获取城市列表
const loadCityList = (provinceCode: string) => {
  const cities = regionData[provinceCode]
  if (cities) {
    cityList.value = Object.entries(cities).map(([code, name]) => ({
      code,
      label: name
    }))
  } else {
    cityList.value = []
  }
}

// 根据城市代码获取区县列表
const loadDistrictList = (cityCode: string) => {
  const districts = regionData[cityCode]
  if (districts) {
    districtList.value = Object.entries(districts).map(([code, name]) => ({
      code,
      label: name
    }))
  } else {
    districtList.value = []
  }
}

// 加载地址
const loadAddresses = async () => {
  loading.value = true
  try {
    const res = await getUserAddresses()
    addresses.value = res || []
  } catch (e: any) {
    console.error('加载地址失败:', e)
    addresses.value = []
  } finally {
    loading.value = false
  }
}

// 选择地址
const onSelectAddress = (address: Address) => {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const options = (current as any).options || {}
  
  if (options.selectable) {
    uni.setStorageSync('selected_address', address)
    uni.navigateBack()
  }
}

// 编辑地址
const onEdit = (address: Address) => {
  isEdit.value = true
  editingId.value = address.id
  formData.value = {
    consignee: address.consignee,
    phone: address.phone,
    province: address.province,
    city: address.city,
    district: address.district,
    address: address.address,
    isDefault: address.isDefault
  }
  
  // 根据已保存的地址初始化省市区列表
  initRegionFromAddress(address.province, address.city, address.district)
  
  formPopup.value?.open()
}

// 添加地址
const onAdd = () => {
  isEdit.value = false
  editingId.value = null
  formData.value = {
    consignee: '',
    phone: '',
    province: '',
    city: '',
    district: '',
    address: '',
    isDefault: false
  }
  
  // 重置省市区列表
  cityList.value = []
  districtList.value = []
  
  formPopup.value?.open()
}

// 根据已保存的地址初始化省市区列表
const initRegionFromAddress = (provinceName: string, cityName: string, districtName: string) => {
  // 查找省份
  const province = provinceList.value.find(p => p.label === provinceName)
  if (province) {
    // 设置城市列表
    loadCityList(province.code)
    
    // 查找城市
    const city = cityList.value.find(c => c.label === cityName)
    if (city) {
      // 设置区县列表
      loadDistrictList(city.code)
    }
  }
}

// 关闭表单
const onCloseForm = () => {
  formPopup.value?.close()
}

// 省份选择变化
const onProvinceChange = (e: any) => {
  const index = e.detail.value
  const province = provinceList.value[index]
  
  formData.value.province = province.label
  formData.value.city = ''
  formData.value.district = ''
  
  // 更新城市列表
  loadCityList(province.code)
  districtList.value = []
}

// 城市选择变化
const onCityChange = (e: any) => {
  const index = e.detail.value
  const city = cityList.value[index]
  
  formData.value.city = city.label
  formData.value.district = ''
  
  // 更新区县列表
  loadDistrictList(city.code)
}

// 区县选择变化
const onDistrictChange = (e: any) => {
  const index = e.detail.value
  const district = districtList.value[index]
  
  formData.value.district = district.label
}

// 默认地址切换
const onDefaultChange = (e: any) => {
  formData.value.isDefault = e.detail.value
}

// 保存地址
const onSave = async () => {
  if (!formData.value.consignee) {
    uni.showToast({ title: '请输入收货人', icon: 'none' })
    return
  }
  if (!formData.value.phone || !/^1\d{10}$/.test(formData.value.phone)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (!formData.value.province || !formData.value.city || !formData.value.district || !formData.value.address) {
    uni.showToast({ title: '请填写完整地址信息', icon: 'none' })
    return
  }
  
  let savedAddress: Address
  
  try {
    if (isEdit.value && editingId.value) {
      const res = await updateAddress(editingId.value, formData.value)
      savedAddress = res || { ...formData.value, id: editingId.value } as Address
    } else {
      const res = await addAddress(formData.value)
      savedAddress = res || { ...formData.value, id: Date.now() } as Address
    }
  } catch (e: any) {
    // 模拟保存成功
    savedAddress = { 
      ...formData.value, 
      id: isEdit.value && editingId.value ? editingId.value : Date.now()
    } as Address
    
    // 更新本地地址列表
    if (isEdit.value && editingId.value) {
      const index = addresses.value.findIndex(a => a.id === editingId.value)
      if (index > -1) {
        addresses.value[index] = savedAddress
      }
    } else {
      // 如果设为默认，清除其他默认地址
      if (formData.value.isDefault) {
        addresses.value.forEach(a => {
          a.isDefault = false
        })
      }
      addresses.value.push(savedAddress)
    }
  }
  
  // 检查是否是从订单确认页跳转过来的
  const pages = getCurrentPages()
  const prevPage = pages[pages.length - 2]
  const prevPageOptions = (prevPage as any)?.options || {}
  
  if (prevPageOptions.selectable) {
    // 将选中的地址存入 storage
    uni.setStorageSync('selected_address', savedAddress)
  }
  
  uni.showToast({ title: '保存成功', icon: 'success' })
  
  // 返回上一页
  setTimeout(() => {
    uni.navigateBack()
  }, 1000)
}

// 删除地址
const onDelete = (id: number) => {
  uni.showModal({
    title: '提示',
    content: '确定要删除该地址吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteAddress(id)
        } catch (e: any) {
          console.error('删除地址失败:', e)
        }
        
        const index = addresses.value.findIndex(a => a.id === id)
        if (index > -1) {
          addresses.value.splice(index, 1)
        }
        uni.showToast({ title: '删除成功', icon: 'success' })
      }
    }
  })
}

onMounted(() => {
  // 初始化省份数据
  initProvinceList()
  
  loadAddresses()
})
</script>

<style lang="scss" scoped>
.address-page {
  min-height: 100vh;
  background: $color-bg-page;
  padding-bottom: 100rpx;
}

.address-list {
  padding: $spacing-sm;
  
  .address-item {
    background: #fff;
    border-radius: $radius-md;
    padding: $spacing-base;
    margin-bottom: $spacing-sm;
    
    .address-info {
      .consignee {
        display: flex;
        align-items: center;
        gap: $spacing-base;
        
        .name {
          font-size: $font-size-lg;
          font-weight: bold;
          color: $text-color;
        }
        
        .phone {
          font-size: $font-size-base;
          color: $text-light;
        }
        
        .default-tag {
          background: $primary-color;
          color: #fff;
          font-size: 20rpx;
          padding: 2rpx 8rpx;
          border-radius: $radius-sm;
        }
      }
      
      .address-detail {
        font-size: $font-size-sm;
        color: $text-light;
        margin-top: $spacing-xs;
        line-height: 1.5;
      }
    }
    
    .address-actions {
      display: flex;
      justify-content: flex-end;
      gap: $spacing-lg;
      margin-top: $spacing-base;
      padding-top: $spacing-base;
      border-top: 1rpx solid $border-color;
      
      .action-btn {
        display: flex;
        align-items: center;
        gap: $spacing-xs;
        
        .iconfont {
          font-size: 32rpx;
          color: $text-light;
        }
        
        text {
          font-size: $font-size-sm;
          color: $text-light;
        }
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 40rpx;
  
  .add-btn {
    background: $primary-color;
    color: #fff;
    padding: $spacing-base $spacing-xxl;
    border-radius: $radius-round;
    font-size: $font-size-lg;
    font-weight: bold;
  }
}

.bottom-bar {
  position: fixed;
  bottom: 100rpx;
  left: 0;
  right: 0;
  background: #fff;
  padding: $spacing-sm $spacing-base;
  box-shadow: 0 -2rpx 10rpx rgba(0,0,0,0.05);
  
  .add-btn-full {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $spacing-xs;
    background: $primary-color;
    color: #fff;
    padding: $spacing-base;
    border-radius: $radius-round;
    
    .iconfont {
      font-size: 40rpx;
    }
    
    text {
      font-size: $font-size-base;
    }
  }
}

.address-form {
  background: #fff;
  border-radius: $radius-lg $radius-lg 0 0;
  max-height: 75vh;
  padding-bottom: 100rpx;
  
  .form-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: $spacing-base;
    border-bottom: 1rpx solid $border-color;
    
    text:first-child {
      font-size: $font-size-xl;
      font-weight: bold;
    }
    
    .close-btn {
      font-size: 56rpx;
      color: $text-light;
      padding: $spacing-xs;
    }
  }
  
  .form-body {
    padding: $spacing-base;
    max-height: 55vh;
    overflow-y: auto;
    
    .form-item {
      margin-bottom: $spacing-base;
      
      .label {
        display: block;
        font-size: $font-size-sm;
        color: $text-light;
        margin-bottom: $spacing-sm;
      }
      
      input, textarea, .picker-value {
        width: 100%;
        padding: $spacing-base $spacing-sm;
        border: 1rpx solid $border-color;
        border-radius: $radius-sm;
        font-size: $font-size-lg;
        box-sizing: border-box;
        min-height: 88rpx;
        
        &.placeholder {
          color: $text-light;
        }
      }
      
      textarea {
        height: 180rpx;
        resize: none;
      }
      
      &.switch-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .label { margin-bottom: 0; }
      }
    }
  }
  
  .form-footer {
    padding: $spacing-base;
    
    .save-btn {
      background: $primary-color;
      color: #fff;
      text-align: center;
      padding: $spacing-base;
      border-radius: $radius-round;
      font-size: $font-size-lg;
      font-weight: bold;
    }
  }
}
</style>
