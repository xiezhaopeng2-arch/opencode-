// 测试服务器连接
const http = require('http');

function testConnection() {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/health',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          data: data
        });
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

async function runTest() {
  console.log('测试服务器连接...');
  
  try {
    const result = await testConnection();
    console.log('✅ 连接成功！');
    console.log('状态码:', result.statusCode);
    console.log('响应数据:', result.data);
  } catch (error) {
    console.log('❌ 连接失败:');
    console.log('错误信息:', error.message);
    console.log('错误代码:', error.code);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 建议：后端服务器可能未运行，请启动服务器');
    } else if (error.code === 'ETIMEDOUT') {
      console.log('💡 建议：服务器响应超时，请检查服务器状态');
    }
  }
}

runTest();