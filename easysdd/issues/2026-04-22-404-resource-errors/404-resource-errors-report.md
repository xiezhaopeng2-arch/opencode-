---
doc_type: issue-report
date: 2026-04-22
slug: 404-resource-errors
status: open
severity: high
tags: [404, static-resources, frontend, tabbar, images]
---

# 404 资源加载失败问题报告

## 问题描述

浏览器控制台报错：`Failed to load resource: the server responded with a status of 404 (Not Found)`

多个静态资源文件无法加载，返回 404 状态码。

## 复现步骤

1. 启动项目
2. 打开浏览器开发者工具
3. 查看 Console 或 Network 面板
4. 出现 404 错误提示

## 影响范围

- 前端页面显示异常
- 部分图标/图片无法显示
- 用户体验受损

## 初步观察

已发现 `static/tabbar/` 目录下缺少部分 tabBar 图标文件：
- `pages.json` 中引用了 `category-active.png`
- 但 `static/tabbar/` 目录中不存在该文件

## 需要排查的模块

1. **creative-mall (小程序前端)**
   - tabBar 图标
   - 页面引用图片
   - 组件引用资源

2. **creative-mall-cms (管理后台)**
   - 静态资源
   - 图片/图标文件

3. **creative-mall-server (后端)**
   - 静态文件服务
   - 上传文件目录

## 期望行为

所有引用的静态资源都能正常加载，不出现 404 错误。
