---
doc_type: decision
category: tech-stack
status: active
title: AI用户行为模拟选用DeepSeek作为LLM
created: 2026-05-18
---

# AI用户行为模拟选用DeepSeek作为LLM

## 背景

在"AI用户行为模拟-虚拟下单数据生成"功能中，需要选择一个LLM来生成用户画像和购买行为序列。

## 决定

选用 **DeepSeek** 作为默认LLM提供商。

## 理由

- 开源：MIT许可证，模型权重公开，无厂商锁定
- 中文能力强：深度求索自研模型，在中文电商场景表现优秀
- 性价比高：API价格约为OpenAI的1/20
- 兼容性好：API兼容OpenAI SDK格式，切换成本极低
- 可本地部署：通过Ollama可在开发环境本地运行，无需外网

## 考虑过的替代方案

| 方案 | 未选理由 |
|------|---------|
| 通义千问 API | 未开源，依赖阿里云生态，切换成本较高 |
| 本地 Ollama (qwen2.5) | 保留为开发环境fallback选项，但API调用更方便 |
| OpenAI API | 成本高、中文电商场景不一定优于DeepSeek、依赖海外服务 |

## 影响

- 代码通过统一 `llmClient.ts` 接口调用，允许通过环境变量切换提供商
- `.env` 需配置 `LLM_API_KEY` 和 `LLM_BASE_URL`
- 可与项目已有技术栈（Node.js/TypeScript）无缝集成

## 相关文档

- `easysdd/features/2026-05-18-ai-user-behavior-simulation/2026-05-18-ai-user-behavior-simulation-design.md`
