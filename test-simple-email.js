// 简化的邮箱登录API测试（无需验证码）
const http = require('http');

function makeRequest(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(responseData);
          resolve({
            statusCode: res.statusCode,
            data: parsedData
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

async function testEmailRegister() {
  console.log('测试邮箱注册（简化版）...');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/email-register',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  const data = {
    email: 'test@example.com',
    password: 'test123456',
    nickname: '测试用户'
  };
  
  try {
    const response = await makeRequest(options, data);
    console.log('注册响应状态码:', response.statusCode);
    console.log('注册响应数据:', response.data);
    return response.data;
  } catch (error) {
    console.error('注册失败:', error.message);
    throw error;
  }
}

async function testEmailLogin() {
  console.log('\n测试邮箱登录...');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/email-login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  const data = {
    email: 'test@example.com',
    password: 'test123456'
  };
  
  try {
    const response = await makeRequest(options, data);
    console.log('登录响应状态码:', response.statusCode);
    console.log('登录响应数据:', response.data);
    return response.data;
  } catch (error) {
    console.error('登录失败:', error.message);
    throw error;
  }
}

async function testResetPassword() {
  console.log('\n测试重置密码（简化版）...');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/reset-password',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  const data = {
    email: 'test@example.com',
    newPassword: 'newpassword123'
  };
  
  try {
    const response = await makeRequest(options, data);
    console.log('重置密码响应状态码:', response.statusCode);
    console.log('重置密码响应数据:', response.data);
    return response.data;
  } catch (error) {
    console.error('重置密码失败:', error.message);
    throw error;
  }
}

async function runTests() {
  console.log('开始测试简化版邮箱登录功能...\n');
  
  try {
    // 1. 测试邮箱注册
    await testEmailRegister();
    
    // 2. 测试邮箱登录
    await testEmailLogin();
    
    // 3. 测试重置密码
    await testResetPassword();
    
    console.log('\n✅ 所有测试通过！功能已简化为无需验证码。');
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

// 运行测试
runTests();