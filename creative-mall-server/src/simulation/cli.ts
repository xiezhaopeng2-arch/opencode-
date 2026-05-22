import { runFullPipeline, runBaselineOnly, runProposalsOnly, getReport } from './orchestrator'
import { initDB, closeDB } from './db'

async function main() {
  await initDB()

  const command = process.argv[2] || 'full'
  console.log(`[Simulation CLI] Running: ${command}`)

  try {
    switch (command) {
      case 'baseline': {
        const result = await runBaselineOnly()
        console.log(result.report)
        break
      }
      case 'proposals': {
        const result = await runProposalsOnly()
        console.log(`Generated ${result.ids.length} proposals (IDs: ${result.ids.join(', ')})`)
        break
      }
      case 'report': {
        const result = await getReport()
        console.log(result.report)
        break
      }
      case 'full':
      default: {
        const report = await runFullPipeline()
        console.log('\n=== 最终报告 ===')
        console.log(report)
        break
      }
    }
  } catch (err) {
    console.error('[Simulation CLI] Error:', err)
    process.exit(1)
  } finally {
    closeDB()
  }
}

main()
