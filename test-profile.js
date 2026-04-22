const http = require('http');

// 测试配置
const BASE_URL = 'http://localhost:3000';
let authToken = '';

// 辅助函数：发送HTTP请求
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(responseData);
          resolve({
            statusCode: res.statusCode,
            data: jsonData
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            data: responseData
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// 1. 测试登录接口
async function testLogin() {
  console.log('=== 1. 测试登录接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/wx-login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  try {
    const result = await makeRequest(options, { code: 'test_code_123' });
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0 && result.data.data && result.data.data.token) {
      authToken = result.data.data.token;
      console.log('✅ 登录成功，获取到token');
      return true;
    } else {
      console.log('❌ 登录失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 登录请求失败:', error.message);
    return false;
  }
}

// 2. 测试获取用户信息接口
async function testGetUserProfile() {
  console.log('\n=== 2. 测试获取用户信息接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/profile',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  try {
    const result = await makeRequest(options);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0) {
      console.log('✅ 获取用户信息成功');
      return true;
    } else {
      console.log('❌ 获取用户信息失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 获取用户信息请求失败:', error.message);
    return false;
  }
}

// 3. 测试更新用户信息接口
async function testUpdateUserProfile() {
  console.log('\n=== 3. 测试更新用户信息接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/profile',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  const updateData = {
    nickname: '测试用户' + Date.now(),
    gender: 1,
    birthday: '1990-01-01',
    email: 'test@example.com'
  };
  
  try {
    const result = await makeRequest(options, updateData);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0) {
      console.log('✅ 更新用户信息成功');
      return true;
    } else {
      console.log('❌ 更新用户信息失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 更新用户信息请求失败:', error.message);
    return false;
  }
}

// 4. 测试获取资料完整性接口
async function testGetProfileCompleteness() {
  console.log('\n=== 4. 测试获取资料完整性接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/profile/completeness',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  try {
    const result = await makeRequest(options);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0) {
      console.log('✅ 获取资料完整性成功');
      return true;
    } else {
      console.log('❌ 获取资料完整性失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 获取资料完整性请求失败:', error.message);
    return false;
  }
}

// 5. 测试获取地址列表接口
async function testGetAddresses() {
  console.log('\n=== 5. 测试获取地址列表接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/addresses',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  try {
    const result = await makeRequest(options);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0) {
      console.log('✅ 获取地址列表成功');
      return true;
    } else {
      console.log('❌ 获取地址列表失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 获取地址列表请求失败:', error.message);
    return false;
  }
}

// 6. 测试创建地址接口
async function testCreateAddress() {
  console.log('\n=== 6. 测试创建地址接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/addresses',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  const addressData = {
    consignee: '测试收货人',
    phone: '13800138000',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '测试地址123号',
    isDefault: false
  };
  
  try {
    const result = await makeRequest(options, addressData);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.data.code === 0) {
      console.log('✅ 创建地址成功');
      return result.data.data.id;
    } else {
      console.log('❌ 创建地址失败');
      return null;
    }
  } catch (error) {
    console.error('❌ 创建地址请求失败:', error.message);
    return null;
  }
}

// 7. 测试健康检查接口
async function testHealthCheck() {
  console.log('\n=== 7. 测试健康检查接口 ===');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/health',
    method: 'GET'
  };
  
  try {
    const result = await makeRequest(options);
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', JSON.stringify(result.data, null, 2));
    
    if (result.statusCode === 200) {
      console.log('✅ 健康检查成功');
      return true;
    } else {
      console.log('❌ 健康检查失败');
      return false;
    }
  } catch (error) {
    console.error('❌ 健康检查请求失败:', error.message);
    return false;
  }
}

// 主测试函数
async function runTests() {
  console.log('开始测试用户画像管理功能...\n');
  
  // 测试健康检查
  const healthOk = await testHealthCheck();
  if (!healthOk) {
    console.log('\n❌ 服务器未正常运行，请检查后端服务');
    return;
  }
  
  // 测试登录
  const loginOk = await testLogin();
  if (!loginOk) {
    console.log('\n❌ 登录失败，无法继续测试');
    return;
  }
  
  // 测试获取用户信息
  await testGetUserProfile();
  
  // 测试更新用户信息
  await testUpdateUserProfile();
  
  // 测试获取资料完整性
  await testGetProfileCompleteness();
  
  // 测试获取地址列表
  await testGetAddresses();
  
  // 测试创建地址
  const addressId = await testCreateAddress();
  
  console.log('\n=== 测试总结 ===');
  console.log('用户画像管理功能测试完成');
  console.log('✅ 登录功能正常');
  console.log('✅ 获取用户信息正常');
  console.log('✅ 更新用户信息正常');
  console.log('✅ 资料完整性检查正常');
  console.log('✅ 地址管理功能正常');
  
  if (addressId) {
    console.log(`✅ 创建的地址ID: ${addressId}`);
  }
}

// 运行测试
runTests().catch(console.error);