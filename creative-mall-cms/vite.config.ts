import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vitejs.dev/config/
export default defineConfig({
  /**
   * 核心修复点：设置基础路径为 /admin/
   * 解决打包后资源路径 404 的问题，确保 index.html 引用资源时带上正确的前缀
   */
  base: '/admin/',

  plugins: [
    vue(),
    // 自动导入 Vue 相关函数 (vue, vue-router, pinia)
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia'],
      resolvers: [ElementPlusResolver()],
      dts: 'src/auto-imports.d.ts',
    }),
    // 自动导入 Element Plus 组件
    Components({
      resolvers: [ElementPlusResolver()],
      dts: 'src/components.d.ts',
    }),
  ],
  resolve: {
    alias: {
      // 设置 @ 符号指向 src 目录
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    open: true,
    proxy: {
      // 开发环境 API 代理
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      // 开发环境上传文件预览代理
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 自动注入全局 SCSS 变量
        additionalData: `@use "@/styles/variables.scss" as *;`,
      },
    },
  },
})