import dotenv from 'dotenv'
import path from 'path'

// .env 从脚本目录加载
dotenv.config({ path: path.resolve(__dirname, '.env') })

export const config = {
  llm: {
    apiKey: process.env.LLM_API_KEY || '',
    baseUrl: process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1',
    model: process.env.LLM_MODEL || 'deepseek-chat',
  },
  mysql: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'creative_mall',
  },
  simulation: {
    profileCount: parseInt(process.env.PROFILE_COUNT || '6', 10),
    instancesPerProfile: parseInt(process.env.INSTANCES_PER_PROFILE || '5', 10),
    days: parseInt(process.env.SIM_DAYS || '7', 10),
    maxConcurrency: parseInt(process.env.MAX_CONCURRENCY || '3', 10),
    useLLM: process.env.USE_LLM !== 'false',
  },
  paths: {
    root: __dirname,
    data: path.resolve(__dirname, 'data'),
    outputs: path.resolve(__dirname, 'outputs'),
  },
}
