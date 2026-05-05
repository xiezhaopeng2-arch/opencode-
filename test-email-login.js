// 测试邮箱登录API的简单脚本
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testEmailRegister() {
  try {
    console.log('测试邮箱注册...');
    const response = await axios.post(`${BASE_URL}/api/auth/email-register`, {
      email: 'test@example.com',
      password: 'test123456',
      nickname: '测试用户'
    });
    
    console.log('注册成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('注册失败:', error.response?.data || error.message);
    throw error;
  }
}

async function testEmailLogin() {
  try {
    console.log('测试邮箱登录...');
    const response = await axios.post(`${BASE_URL}/api/auth/email-login`, {
      email: 'test@example.com',
      password: 'test123456'
    });
    
    console.log('登录成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('登录失败:', error.response?.data || error.message);
    throw error;
  }
}

async function testSendVerificationCode() {
  try {
    console.log('测试发送验证码...');
    const response = await axios.post(`${BASE_URL}/api/auth/send-verification-code`, {
      email: 'test@example.com',
      type: 'register'
    });
    
    console.log('验证码发送成功:', response.data);
    return response.data;
  } catch (error) {
    console.error('验证码发送失败:', error.response?.data || error.message);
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
    
    console.log('\n所有测试通过！');
  } catch (error) {
    console.error('\n测试失败:', error.message);
  }
}

// 运行测试
runTests();