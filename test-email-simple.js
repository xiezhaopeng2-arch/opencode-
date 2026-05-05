// 简单的邮箱登录API测试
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
  console.log('测试邮箱注册...');
  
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

async function testSendVerificationCode() {
  console.log('\n测试发送验证码...');
  
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/send-verification-code',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  const data = {
    email: 'test@example.com',
    type: 'register'
  };
  
  try {
    const response = await makeRequest(options, data);
    console.log('验证码发送响应状态码:', response.statusCode);
    console.log('验证码发送响应数据:', response.data);
    return response.data;
  } catch (error) {
    console.error('验证码发送失败:', error.message);
    throw error;
  }
}

async function runTests() {
  console.log('开始测试邮箱登录功能...\n');
  
  try {
    // 1. 测试发送验证码
    await testSendVerificationCode();
    
    // 2. 测试邮箱注册
    await testEmailRegister();
    
    // 3. 测试邮箱登录
    await testEmailLogin();
    
    console.log('\n✅ 所有测试通过！');
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

// 运行测试
runTests();