const http = require('http');

// 测试登录接口
function testLogin() {
  const data = JSON.stringify({
    code: 'test_code'
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/wx-login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  const req = http.request(options, (res) => {
    console.log(`状态码: ${res.statusCode}`);
    
    let responseData = '';
    
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    
    res.on('end', () => {
      console.log('响应数据:', responseData);
      try {
        const jsonData = JSON.parse(responseData);
        console.log('解析后的数据:', jsonData);
        
        // 如果登录成功，测试获取用户信息
        if (jsonData.code === 0 && jsonData.data && jsonData.data.token) {
          testGetUserProfile(jsonData.data.token);
        }
      } catch (e) {
        console.error('解析JSON失败:', e.message);
      }
    });
  });

  req.on('error', (error) => {
    console.error('请求失败:', error.message);
  });

  req.write(data);
  req.end();
}

// 测试获取用户信息接口
function testGetUserProfile(token) {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/profile',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };

  const req = http.request(options, (res) => {
    console.log(`\n获取用户信息状态码: ${res.statusCode}`);
    
    let responseData = '';
    
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    
    res.on('end', () => {
      console.log('用户信息响应数据:', responseData);
      try {
        const jsonData = JSON.parse(responseData);
        console.log('解析后的用户信息:', jsonData);
        
        // 测试资料完整性检查
        testGetProfileCompleteness(token);
      } catch (e) {
        console.error('解析JSON失败:', e.message);
      }
    });
  });

  req.on('error', (error) => {
    console.error('获取用户信息失败:', error.message);
  });

  req.end();
}

// 测试资料完整性检查接口
function testGetProfileCompleteness(token) {
  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/user/profile/completeness',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };

  const req = http.request(options, (res) => {
    console.log(`\n获取资料完整性状态码: ${res.statusCode}`);
    
    let responseData = '';
    
    res.on('data', (chunk) => {
      responseData += chunk;
    });
    
    res.on('end', () => {
      console.log('资料完整性响应数据:', responseData);
      try {
        const jsonData = JSON.parse(responseData);
        console.log('解析后的资料完整性:', jsonData);
      } catch (e) {
        console.error('解析JSON失败:', e.message);
      }
    });
  });

  req.on('error', (error) => {
    console.error('获取资料完整性失败:', error.message);
  });

  req.end();
}

// 开始测试
console.log('开始测试API接口...');
testLogin();