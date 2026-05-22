#!/usr/bin/env ts-node
/**
 * AI 用户行为模拟脚本
 *
 * 不修改任何项目源码，所有模拟数据写入本地 SQLite。
 * 从 MySQL 只读读取真实商品数据，调用 DeepSeek/OpenAI 生成画像。
 *
 * 使用:
 *   npm run simulate
 *   npm run simulate:fast        # 纯规则模式，5画像×3用户
 *   npx ts-node simulate.ts --profiles=8 --instances=5 --days=7
 */

import path from 'path'
import fs from 'fs'
import { config } from './config'
import type { SimAction, AnalysisResult } from './types'
import { generatePersonas, instantiateUsers } from './services/persona-engine'
import { readProducts } from './services/product-reader'
import { MockDatabase } from './services/mock-db'
import { simulateUserBehavior, simulateUserBehaviorWithLLM } from './services/behavior-engine'
import { analyzeResults, writeReportToFile } from './services/analysis-engine'

// ==================== CLI 参数解析 ====================

function parseArgs(): {
  profiles: number
  instances: number
  days: number
  useLlm: boolean
} {
  const args = process.argv.slice(2)
  const get = (flag: string, fallback: number | string) => {
    const idx = args.indexOf(flag)
    if (idx === -1 || idx + 1 >= args.length) return fallback
    const val = args[idx + 1]
    if (typeof fallback === 'number') {
      const n = parseInt(val, 10)
      return isNaN(n) ? fallback : n
    }
    return val === 'true' || val === 'false' ? val === 'true' : val
  }

  return {
    profiles: get('--profiles', config.simulation.profileCount) as number,
    instances: get('--instances', config.simulation.instancesPerProfile) as number,
    days: get('--days', config.simulation.days) as number,
    useLlm: get('--use-llm', config.simulation.useLLM ? 'true' : 'false') === 'true',
  }
}

// ==================== 主流程 ====================

async function main(): Promise<void> {
  console.log('='.repeat(56))
  console.log('  AI 用户行为模拟脚本')
  console.log('  数据目录: ./data/mock.db')
  console.log('  报告输出: ./outputs/')
  console.log('='.repeat(56))

  const cli = parseArgs()
  const runId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const db = new MockDatabase(runId)
  await db.init()

  try {
    // Step 1: 读取真实商品（只读 MySQL）
    console.log('\n[Step 1/5] 读取真实商品数据...')
    const { products, categoryNames } = await readProducts()
    if (products.length === 0) {
      throw new Error('未读取到商品数据，请检查 MySQL 连接和 PRODUCTS 表')
    }

    // Step 2: 生成用户画像
    console.log('\n[Step 2/5] 生成用户画像...')
    const personas = await generatePersonas(categoryNames)
    const users = instantiateUsers(personas, cli.instances)
    console.log(`   ${personas.length} 种画像 × ${cli.instances} 实例 = ${users.length} 个模拟用户`)

    // 保存运行记录
    db.saveRun({
      profileCount: personas.length,
      instancesPerProfile: cli.instances,
      days: cli.days,
      useLLM: cli.useLlm,
      totalUsers: users.length,
    })
    db.saveUsers(users)

    // Step 3: 模拟购买行为
    console.log(`\n[Step 3/5] 模拟 ${cli.days} 天购买行为...`)
    console.log(`   决策模式: ${cli.useLlm ? 'LLM + 规则混合' : '纯规则引擎'}`)

    let actions: SimAction[]
    if (cli.useLlm) {
      actions = await simulateUserBehaviorWithLLM(users, products, cli.days, personas)
    } else {
      actions = simulateUserBehavior(users, products, cli.days, personas)
    }

    // 保存行为数据
    db.saveActions(actions)

    // Step 4: 数据分析
    console.log('\n[Step 4/5] 分析模拟数据...')
    const { users: dbUsers } = db.readDataForAnalysis()
    const result = analyzeResults(runId, dbUsers, actions)

    // 输出分析摘要
    console.log(`\n📊 分析摘要:`)
    console.log(`   ├ 用户: ${result.summary.totalUsers}`)
    console.log(`   ├ 行为: ${result.summary.totalActions} (订单: ${result.summary.totalOrders})`)
    console.log(`   ├ 营收: ¥${result.summary.totalRevenue}`)
    console.log(`   ├ 客单价: ¥${result.summary.avgOrderValue}`)
    console.log(`   └ 转化率: ${result.funnel.overall}`)

    // Step 5: 输出报告
    console.log('\n[Step 5/5] 生成分析报告...')
    const reportPath = writeReportToFile(result)
    saveJsonOutput(runId, result)

    // 完成
    db.completeRun()
    db.close()

    console.log(`\n✅ 模拟完成!`)
    console.log(`   运行 ID: ${runId}`)
    console.log(`   数据文件: ${path.resolve(config.paths.data, 'mock.db')}`)
    console.log(`   分析报告: ${reportPath}`)
    console.log(`   数据摘要: ${path.resolve(config.paths.outputs, `${runId}-summary.json`)}`)
    console.log()

  } catch (err: any) {
    console.error(`\n❌ 模拟失败: ${err.message}`)
    db.failRun(err.message)
    db.close()
    process.exit(1)
  }
}

function saveJsonOutput(runId: string, result: AnalysisResult): void {
  const outputDir = config.paths.outputs
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  // 保存完整结果 JSON
  fs.writeFileSync(
    path.resolve(outputDir, `${runId}-summary.json`),
    JSON.stringify({
      runId,
      generatedAt: result.generatedAt,
      summary: result.summary,
      funnel: result.funnel,
      personaPerformance: result.personaPerformance,
      topRecommendations: result.topRecommendations,
    }, null, 2),
    'utf-8',
  )
}

main()
