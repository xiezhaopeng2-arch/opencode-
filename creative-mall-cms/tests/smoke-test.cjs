/**
 * 广西规划馆文创商城 - CMS Smoke测试
 * 
 * 这个脚本用于验证CMS项目的基本结构和配置
 * 不是完整的单元测试，而是快速验证项目是否正常
 */

const fs = require('fs');
const path = require('path');

// 颜色定义
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

// 测试结果
const results = {
  passed: 0,
  failed: 0,
  warnings: 0,
};

// 辅助函数
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function pass(message) {
  results.passed++;
  log(`✓ ${message}`, 'green');
}

function fail(message) {
  results.failed++;
  log(`✗ ${message}`, 'red');
}

function warn(message) {
  results.warnings++;
  log(`⚠ ${message}`, 'yellow');
}

// 测试函数
function testProjectStructure() {
  log('\n1. 检查项目结构...', 'blue');
  
  const requiredFiles = [
    'package.json',
    'src/main.ts',
    'src/App.vue',
    'src/router/index.ts',
  ];
  
  const requiredDirs = [
    'src/views',
    'src/components',
    'src/api',
    'src/stores',
    'src/layouts',
  ];
  
  // 检查必要文件
  requiredFiles.forEach(file => {
    const filePath = path.join(__dirname, '..', file);
    if (fs.existsSync(filePath)) {
      pass(`文件存在: ${file}`);
    } else {
      fail(`文件缺失: ${file}`);
    }
  });
  
  // 检查必要目录
  requiredDirs.forEach(dir => {
    const dirPath = path.join(__dirname, '..', dir);
    if (fs.existsSync(dirPath)) {
      pass(`目录存在: ${dir}`);
    } else {
      fail(`目录缺失: ${dir}`);
    }
  });
}

function testViewStructure() {
  log('\n2. 检查视图结构...', 'blue');
  
  const requiredViews = [
    'dashboard',      // 仪表盘
    'product',        // 商品管理
    'order',          // 订单管理
    'user',           // 用户管理
    'marketing',      // 营销管理
    'settings',       // 系统设置
  ];
  
  requiredViews.forEach(view => {
    const viewDir = path.join(__dirname, '..', 'src', 'views', view);
    if (fs.existsSync(viewDir)) {
      // 检查是否有.vue文件
      const files = fs.readdirSync(viewDir);
      const vueFiles = files.filter(f => f.endsWith('.vue'));
      if (vueFiles.length > 0) {
        pass(`视图存在: ${view} (${vueFiles.length}个组件)`);
      } else {
        warn(`视图目录存在但无.vue文件: ${view}`);
      }
    } else {
      fail(`视图缺失: ${view}`);
    }
  });
}

function testRouterStructure() {
  log('\n3. 检查路由结构...', 'blue');
  
  const routerDir = path.join(__dirname, '..', 'src', 'router');
  if (fs.existsSync(routerDir)) {
    const files = fs.readdirSync(routerDir);
    const tsFiles = files.filter(f => f.endsWith('.ts') || f.endsWith('.js'));
    
    if (tsFiles.length > 0) {
      pass(`路由文件存在: ${tsFiles.length}个文件`);
      
      // 检查关键路由文件
      const requiredRouterFiles = ['index.ts'];
      requiredRouterFiles.forEach(file => {
        if (tsFiles.includes(file)) {
          pass(`关键路由文件存在: ${file}`);
        } else {
          fail(`关键路由文件缺失: ${file}`);
        }
      });
    } else {
      fail('路由目录为空');
    }
  } else {
    fail('路由目录缺失');
  }
}

function testApiStructure() {
  log('\n4. 检查API结构...', 'blue');
  
  const apiDir = path.join(__dirname, '..', 'src', 'api');
  if (fs.existsSync(apiDir)) {
    const files = fs.readdirSync(apiDir);
    const tsFiles = files.filter(f => f.endsWith('.ts') || f.endsWith('.js'));
    
    if (tsFiles.length > 0) {
      pass(`API文件存在: ${tsFiles.length}个文件`);
      
      // 检查关键API文件
      const requiredApis = ['index.ts', 'product.ts', 'order.ts', 'user.ts'];
      requiredApis.forEach(api => {
        if (tsFiles.includes(api)) {
          pass(`关键API文件存在: ${api}`);
        } else {
          warn(`关键API文件缺失: ${api}`);
        }
      });
    } else {
      fail('API目录为空');
    }
  } else {
    fail('API目录缺失');
  }
}

function testStoreStructure() {
  log('\n5. 检查状态管理...', 'blue');
  
  const storesDir = path.join(__dirname, '..', 'src', 'stores');
  if (fs.existsSync(storesDir)) {
    const files = fs.readdirSync(storesDir);
    const tsFiles = files.filter(f => f.endsWith('.ts') || f.endsWith('.js'));
    
    if (tsFiles.length > 0) {
      pass(`Store文件存在: ${tsFiles.length}个文件`);
      
      // 检查关键store
      const requiredStores = ['index.ts', 'user.ts', 'permission.ts'];
      requiredStores.forEach(store => {
        if (tsFiles.includes(store)) {
          pass(`关键Store存在: ${store}`);
        } else {
          warn(`关键Store缺失: ${store}`);
        }
      });
    } else {
      fail('Store目录为空');
    }
  } else {
    fail('Store目录缺失');
  }
}

function testComponentStructure() {
  log('\n6. 检查组件结构...', 'blue');
  
  const componentsDir = path.join(__dirname, '..', 'src', 'components');
  if (fs.existsSync(componentsDir)) {
    const files = fs.readdirSync(componentsDir);
    const vueFiles = files.filter(f => f.endsWith('.vue'));
    
    if (vueFiles.length > 0) {
      pass(`组件文件存在: ${vueFiles.length}个文件`);
      
      // 检查关键组件
      const requiredComponents = ['Table.vue', 'Form.vue', 'Dialog.vue'];
      requiredComponents.forEach(component => {
        if (vueFiles.includes(component)) {
          pass(`关键组件存在: ${component}`);
        } else {
          warn(`关键组件缺失: ${component}`);
        }
      });
    } else {
      fail('组件目录为空');
    }
  } else {
    fail('组件目录缺失');
  }
}

function testPackageJson() {
  log('\n7. 检查package.json配置...', 'blue');
  
  const packagePath = path.join(__dirname, '..', 'package.json');
  if (fs.existsSync(packagePath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      
      // 检查必要字段
      const requiredFields = ['name', 'version', 'scripts', 'dependencies'];
      requiredFields.forEach(field => {
        if (packageJson[field]) {
          pass(`package.json包含: ${field}`);
        } else {
          fail(`package.json缺失: ${field}`);
        }
      });
      
      // 检查关键依赖
      const requiredDeps = ['vue', 'vue-router', 'pinia', 'element-plus', 'axios'];
      requiredDeps.forEach(dep => {
        if (packageJson.dependencies && packageJson.dependencies[dep]) {
          pass(`关键依赖存在: ${dep}`);
        } else {
          warn(`关键依赖缺失: ${dep}`);
        }
      });
      
      // 检查脚本
      const requiredScripts = ['dev', 'build'];
      requiredScripts.forEach(script => {
        if (packageJson.scripts && packageJson.scripts[script]) {
          pass(`构建脚本存在: ${script}`);
        } else {
          warn(`构建脚本缺失: ${script}`);
        }
      });
      
    } catch (error) {
      fail(`package.json解析失败: ${error.message}`);
    }
  } else {
    fail('package.json文件缺失');
  }
}

function testTypeScriptConfig() {
  log('\n8. 检查TypeScript配置...', 'blue');
  
  const tsConfigPath = path.join(__dirname, '..', 'tsconfig.json');
  if (fs.existsSync(tsConfigPath)) {
    pass('tsconfig.json存在');
    
    try {
      const tsConfig = JSON.parse(fs.readFileSync(tsConfigPath, 'utf8'));
      if (tsConfig.compilerOptions) {
        pass('TypeScript编译器选项配置正常');
      } else {
        warn('TypeScript编译器选项缺失');
      }
    } catch (error) {
      fail(`tsconfig.json解析失败: ${error.message}`);
    }
  } else {
    warn('tsconfig.json文件缺失');
  }
}

function testViteConfig() {
  log('\n9. 检查Vite配置...', 'blue');
  
  const viteConfigPath = path.join(__dirname, '..', 'vite.config.ts');
  if (fs.existsSync(viteConfigPath)) {
    pass('vite.config.ts存在');
  } else {
    warn('vite.config.ts文件缺失');
  }
}

function testElementPlusIntegration() {
  log('\n10. 检查Element Plus集成...', 'blue');
  
  const mainPath = path.join(__dirname, '..', 'src', 'main.ts');
  if (fs.existsSync(mainPath)) {
    try {
      const mainContent = fs.readFileSync(mainPath, 'utf8');
      if (mainContent.includes('element-plus') || mainContent.includes('ElementPlus')) {
        pass('Element Plus已集成');
      } else {
        warn('Element Plus可能未正确集成');
      }
    } catch (error) {
      fail(`main.ts读取失败: ${error.message}`);
    }
  } else {
    fail('main.ts文件缺失');
  }
}

// 主测试函数
function runSmokeTests() {
  log('========================================', 'bright');
  log('广西规划馆文创商城 - CMS Smoke测试', 'bright');
  log('========================================', 'bright');
  
  testProjectStructure();
  testViewStructure();
  testRouterStructure();
  testApiStructure();
  testStoreStructure();
  testComponentStructure();
  testPackageJson();
  testTypeScriptConfig();
  testViteConfig();
  testElementPlusIntegration();
  
  log('\n========================================', 'bright');
  log('测试结果汇总:', 'bright');
  log(`通过: ${results.passed}`, 'green');
  log(`失败: ${results.failed}`, 'red');
  log(`警告: ${results.warnings}`, 'yellow');
  log('========================================', 'bright');
  
  if (results.failed > 0) {
    log('\n❌ Smoke测试失败！请检查上述错误。', 'red');
    process.exit(1);
  } else if (results.warnings > 0) {
    log('\n⚠️  Smoke测试通过，但有警告。', 'yellow');
    process.exit(0);
  } else {
    log('\n✅ Smoke测试全部通过！', 'green');
    process.exit(0);
  }
}

// 运行测试
runSmokeTests();