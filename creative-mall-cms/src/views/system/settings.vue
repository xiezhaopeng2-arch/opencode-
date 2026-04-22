<template>
  <div class="page-container">
    <el-card shadow="never" v-loading="loading">
      <template #header>
        <span>基础设置</span>
      </template>
      
      <el-form :model="form" label-width="150px" style="max-width: 600px">
        <el-form-item label="商城名称">
          <el-input v-model="form.siteName" placeholder="请输入商城名称" />
        </el-form-item>
        
        <el-form-item label="商城Logo">
          <el-upload
            action="#"
            list-type="picture-card"
            :auto-upload="false"
            :show-file-list="false"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        
        <el-form-item label="联系电话">
          <el-input v-model="form.phone" placeholder="请输入联系电话" />
        </el-form-item>
        
        <el-form-item label="联系邮箱">
          <el-input v-model="form.email" placeholder="请输入联系邮箱" />
        </el-form-item>
        
        <el-form-item label="商城地址">
          <el-input v-model="form.address" type="textarea" :rows="2" placeholder="请输入商城地址" />
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20" v-loading="loading">
      <template #header>
        <span>运费设置</span>
      </template>
      
      <el-form :model="form" label-width="150px" style="max-width: 600px">
        <el-form-item label="默认运费">
          <el-input-number v-model="form.defaultFreight" :min="0" :precision="2" />
          <span class="ml-10">元</span>
        </el-form-item>
        
        <el-form-item label="免运费门槛">
          <el-input-number v-model="form.freeFreightAmount" :min="0" :precision="2" />
          <span class="ml-10">元（0表示不设免运费）</span>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20" v-loading="loading">
      <template #header>
        <span>支付设置</span>
      </template>
      
      <el-form :model="form" label-width="150px" style="max-width: 600px">
        <el-form-item label="微信支付">
          <el-switch v-model="form.wechatPayEnabled" />
        </el-form-item>
        
        <el-form-item label="微信AppId">
          <el-input v-model="form.wechatAppId" placeholder="请输入微信AppId" />
        </el-form-item>
        
        <el-form-item label="微信AppSecret">
          <el-input v-model="form.wechatAppSecret" type="password" placeholder="请输入微信AppSecret" show-password />
        </el-form-item>
      </el-form>
    </el-card>

    <div class="mt-20">
      <el-button type="primary" @click="handleSave" :loading="saving">保存设置</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAllSettings, saveSettings } from '@/api'

const loading = ref(false)
const saving = ref(false)

const form = reactive({
  siteName: '',
  siteLogo: '',
  phone: '',
  email: '',
  address: '',
  defaultFreight: 0,
  freeFreightAmount: 0,
  wechatPayEnabled: false,
  wechatAppId: '',
  wechatAppSecret: '',
})

// 加载设置
async function loadSettings() {
  loading.value = true
  try {
    const { data } = await getAllSettings()
    
    // 基础设置
    if (data.base) {
      form.siteName = data.base.siteName || ''
      form.siteLogo = data.base.siteLogo || ''
      form.phone = data.base.phone || ''
      form.email = data.base.email || ''
      form.address = data.base.address || ''
    }
    
    // 运费设置
    if (data.freight) {
      form.defaultFreight = data.freight.defaultFreight || 0
      form.freeFreightAmount = data.freight.freeFreightAmount || 0
    }
    
    // 支付设置
    if (data.payment) {
      form.wechatPayEnabled = data.payment.wechatPayEnabled || false
      form.wechatAppId = data.payment.wechatAppId || ''
      form.wechatAppSecret = data.payment.wechatAppSecret || ''
    }
  } catch (error) {
    console.error('加载设置失败:', error)
    ElMessage.error('加载设置失败')
  } finally {
    loading.value = false
  }
}

// 保存设置
async function handleSave() {
  saving.value = true
  try {
    // 分三组保存
    await Promise.all([
      saveSettings('base', {
        siteName: form.siteName,
        siteLogo: form.siteLogo,
        phone: form.phone,
        email: form.email,
        address: form.address,
      }),
      saveSettings('freight', {
        defaultFreight: form.defaultFreight,
        freeFreightAmount: form.freeFreightAmount,
      }),
      saveSettings('payment', {
        wechatPayEnabled: form.wechatPayEnabled,
        wechatAppId: form.wechatAppId,
        wechatAppSecret: form.wechatAppSecret,
      }),
    ])
    
    ElMessage.success('保存成功')
  } catch (error) {
    console.error('保存设置失败:', error)
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadSettings()
})
</script>
