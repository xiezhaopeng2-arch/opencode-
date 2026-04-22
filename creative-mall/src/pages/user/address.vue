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
      <image src="/static/empty-address.png" mode="aspectFit" />
      <text>暂无收货地址</text>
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
            <text class="label">所在地区</text>
            <picker mode="region" @change="onRegionChange">
              <view class="picker-value">
                {{ formData.province || '请选择省市区' }}
              </view>
            </picker>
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

// 加载地址
const loadAddresses = async () => {
  loading.value = true
  try {
    const res = await uni.request({
      url: '/api/addresses',
      method: 'GET'
    })
    addresses.value = (res.data as any)?.data || []
  } catch (e: any) {
    // 使用示例数据
    addresses.value = [
      {
        id: 1,
        consignee: '张三',
        phone: '13800138000',
        province: '广西壮族自治区',
        city: '南宁市',
        district: '青秀区',
        address: '民族大道100号',
        isDefault: true
      }
    ]
  } finally {
    loading.value = false
  }
}

// 选择地址
const onSelectAddress = (address: Address) => {
  // 如果是从选择模式过来，返回选中地址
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
  formPopup.value?.open()
}

// 关闭表单
const onCloseForm = () => {
  formPopup.value?.close()
}

// 地区选择
const onRegionChange = (e: any) => {
  const values = e.detail.value
  formData.value.province = values[0]
  formData.value.city = values[1]
  formData.value.district = values[2]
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
  if (!formData.value.province || !formData.value.address) {
    uni.showToast({ title: '请选择地区和详细地址', icon: 'none' })
    return
  }
  
  try {
    if (isEdit.value && editingId.value) {
      await uni.request({
        url: `/api/addresses/${editingId.value}`,
        method: 'PUT',
        data: formData.value
      })
    } else {
      await uni.request({
        url: '/api/addresses',
        method: 'POST',
        data: formData.value
      })
    }
    
    uni.showToast({ title: '保存成功', icon: 'success' })
    onCloseForm()
    loadAddresses()
  } catch (e: any) {
    // 模拟保存成功
    if (isEdit.value && editingId.value) {
      const index = addresses.value.findIndex(a => a.id === editingId.value)
      if (index > -1) {
        addresses.value[index] = { ...formData.value, id: editingId.value } as Address
      }
    } else {
      const newId = Date.now()
      addresses.value.push({ ...formData.value, id: newId } as Address)
    }
    
    // 如果设为默认
    if (formData.value.isDefault) {
      addresses.value.forEach(a => {
        if (a.id !== newId) a.isDefault = false
      })
    }
    
    uni.showToast({ title: '保存成功', icon: 'success' })
    onCloseForm()
  }
}

// 删除地址
const onDelete = (id: number) => {
  uni.showModal({
    title: '提示',
    content: '确定要删除该地址吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await uni.request({
            url: `/api/addresses/${id}`,
            method: 'DELETE'
          })
        } catch (e: any) {
          // 模拟删除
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
  loadAddresses()
})
</script>

<style lang="scss" scoped>
.address-page {
  min-height: 100vh;
  background: $bg-color;
  padding-bottom: 120rpx;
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
  padding-top: 200rpx;
  
  image {
    width: 300rpx;
    height: 300rpx;
    margin-bottom: $spacing-base;
  }
  
  text {
    font-size: $font-size-base;
    color: $text-light;
    margin-bottom: $spacing-lg;
  }
  
  .add-btn {
    background: $primary-color;
    color: #fff;
    padding: $spacing-sm $spacing-xl;
    border-radius: $radius-round;
    font-size: $font-size-base;
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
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
  max-height: 80vh;
  
  .form-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: $spacing-base;
    border-bottom: 1rpx solid $border-color;
    
    text:first-child {
      font-size: $font-size-lg;
      font-weight: bold;
    }
    
    .close-btn {
      font-size: 48rpx;
      color: $text-light;
    }
  }
  
  .form-body {
    padding: $spacing-base;
    max-height: 60vh;
    overflow-y: auto;
    
    .form-item {
      margin-bottom: $spacing-base;
      
      .label {
        display: block;
        font-size: $font-size-sm;
        color: $text-light;
        margin-bottom: $spacing-xs;
      }
      
      input, textarea, .picker-value {
        width: 100%;
        padding: $spacing-sm;
        border: 1rpx solid $border-color;
        border-radius: $radius-sm;
        font-size: $font-size-base;
        box-sizing: border-box;
      }
      
      textarea {
        height: 120rpx;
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
      font-size: $font-size-base;
    }
  }
}
</style>