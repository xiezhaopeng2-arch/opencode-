import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import path from 'path'
import fs from 'fs'
import { config } from '../config'
import type { SimUser, SimAction } from '../types'

/**
 * 独立的 SQLite 数据库（基于 sql.js，纯 WASM 无需编译）
 * 存放所有模拟数据，和真实业务数据库（MySQL）完全隔离
 */
export class MockDatabase {
  private db!: SqlJsDatabase
  public readonly runId: string
  private dbPath: string
  private initialized = false

  constructor(runId: string) {
    this.runId = runId
    const dataDir = config.paths.data
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }
    this.dbPath = path.resolve(dataDir, 'mock.db')
  }

  async init(): Promise<void> {
    if (this.initialized) return

    const SQL = await initSqlJs()

    // 如果已有数据库文件，加载它
    if (fs.existsSync(this.dbPath)) {
      const buffer = fs.readFileSync(this.dbPath)
      this.db = new SQL.Database(buffer)
    } else {
      this.db = new SQL.Database()
    }

    this.initSchema()
    this.initialized = true
  }

  private initSchema(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS simulation_runs (
        id TEXT PRIMARY KEY,
        profile_count INTEGER,
        instances_per_profile INTEGER,
        days INTEGER,
        use_llm INTEGER,
        total_users INTEGER,
        total_actions INTEGER DEFAULT 0,
        status TEXT DEFAULT 'running',
        started_at TEXT,
        completed_at TEXT
      )
    `)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS mock_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        simulation_run_id TEXT NOT NULL,
        persona_name TEXT,
        nickname TEXT,
        age INTEGER,
        gender INTEGER,
        consumer_level TEXT,
        price_sensitivity REAL,
        preferred_categories TEXT,
        daily_active_prob REAL,
        order_frequency TEXT
      )
    `)
    this.db.run(`
      CREATE TABLE IF NOT EXISTS mock_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        simulation_run_id TEXT NOT NULL,
        user_id INTEGER,
        action_type TEXT,
        product_id INTEGER,
        product_name TEXT,
        category_name TEXT,
        quantity INTEGER,
        unit_price REAL,
        total_amount REAL,
        day INTEGER,
        hour INTEGER
      )
    `)
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_actions_run ON mock_actions(simulation_run_id)
    `)
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_users_run ON mock_users(simulation_run_id)
    `)
  }

  /** 保存模拟运行记录 */
  saveRun(params: {
    profileCount: number
    instancesPerProfile: number
    days: number
    useLLM: boolean
    totalUsers: number
  }): void {
    const stmt = this.db.prepare(`
      INSERT INTO simulation_runs (id, profile_count, instances_per_profile, days, use_llm, total_users, started_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `)
    stmt.run([
      this.runId,
      params.profileCount,
      params.instancesPerProfile,
      params.days,
      params.useLLM ? 1 : 0,
      params.totalUsers,
    ])
    stmt.free()
    this.save()
  }

  /** 保存模拟用户 */
  saveUsers(users: SimUser[]): void {
    const stmt = this.db.prepare(`
      INSERT INTO mock_users (simulation_run_id, persona_name, nickname, age, gender, consumer_level,
        price_sensitivity, preferred_categories, daily_active_prob, order_frequency)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const u of users) {
      stmt.run([
        this.runId,
        u.personaName,
        u.nickname,
        u.age,
        u.gender,
        u.consumerLevel,
        u.priceSensitivity,
        JSON.stringify(u.preferredCategories),
        u.dailyActiveProb,
        u.orderFrequency,
      ])
    }
    stmt.free()
    this.save()
  }

  /** 保存模拟行为 */
  saveActions(actions: SimAction[]): void {
    if (actions.length === 0) return

    const stmt = this.db.prepare(`
      INSERT INTO mock_actions (simulation_run_id, user_id, action_type, product_id, product_name,
        category_name, quantity, unit_price, total_amount, day, hour)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const a of actions) {
      stmt.run([
        this.runId,
        a.userId,
        a.actionType,
        a.productId,
        a.productName,
        a.categoryName,
        a.quantity,
        a.unitPrice,
        a.totalAmount,
        a.day,
        a.hour,
      ])
    }
    stmt.free()

    // 更新总行为数
    this.db.run(
      `UPDATE simulation_runs SET total_actions = total_actions + ? WHERE id = ?`,
      [actions.length, this.runId],
    )
    this.save()
  }

  /** 标记完成 */
  completeRun(): void {
    this.db.run(
      `UPDATE simulation_runs SET status = 'completed', completed_at = datetime('now') WHERE id = ?`,
      [this.runId],
    )
    this.save()
  }

  /** 标记失败 */
  failRun(error: string): void {
    this.db.run(
      `UPDATE simulation_runs SET status = 'failed', completed_at = datetime('now') WHERE id = ?`,
      [this.runId],
    )
    this.save()
  }

  /** 读取数据用于分析 */
  readDataForAnalysis(): { users: any[]; actions: SimAction[] } {
    const userResult = this.db.exec(
      'SELECT * FROM mock_users WHERE simulation_run_id = ?',
      [this.runId],
    )
    const actionResult = this.db.exec(
      'SELECT * FROM mock_actions WHERE simulation_run_id = ?',
      [this.runId],
    )

    const users = this.rowsToObjects(userResult)
    const actions = this.rowsToObjects(actionResult) as SimAction[]
    return { users, actions }
  }

  /** 保存数据库到文件 */
  private save(): void {
    const data = this.db.export()
    const buffer = Buffer.from(data)
    // 写入临时文件再重命名，防止写一半崩溃
    const tmpPath = this.dbPath + '.tmp'
    fs.writeFileSync(tmpPath, buffer)
    fs.renameSync(tmpPath, this.dbPath)
  }

  /** 清理旧数据 */
  cleanOldRuns(keepCount = 5): void {
    const runs = this.db.exec(
      `SELECT id FROM simulation_runs ORDER BY started_at DESC LIMIT ${keepCount + 1} OFFSET ${keepCount}`,
    )
    for (const run of runs) {
      for (let i = 0; i < run.values.length; i++) {
        const oldId = run.values[i][0] as string
        this.db.run(`DELETE FROM mock_actions WHERE simulation_run_id = ?`, [oldId])
        this.db.run(`DELETE FROM mock_users WHERE simulation_run_id = ?`, [oldId])
        this.db.run(`DELETE FROM simulation_runs WHERE id = ?`, [oldId])
      }
    }
    this.save()
  }

  /** 把 sql.js 的查询结果转为对象数组 */
  private rowsToObjects(result: any[]): any[] {
    if (result.length === 0) return []
    const { columns, values } = result[0]
    if (!values) return []
    return values.map((row: any[]) => {
      const obj: any = {}
      for (let i = 0; i < columns.length; i++) {
        obj[columns[i]] = row[i]
      }
      return obj
    })
  }

  close(): void {
    if (this.db) {
      this.save()
      this.db.close()
    }
  }
}
