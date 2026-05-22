import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

const DB_PATH = join(__dirname, 'simulation.db')

let db: SqlJsDatabase | null = null

export async function initDB(): Promise<SqlJsDatabase> {
  if (db) return db

  const SQL = await initSqlJs()

  if (existsSync(DB_PATH)) {
    const buffer = readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  // 运行 schema
  const schemaPath = join(__dirname, 'schema.sql')
  const schema = readFileSync(schemaPath, 'utf-8')
  db.run(schema)
  saveDB()

  return db
}

function saveDB(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(DB_PATH, buffer)
}

export function queryAll(sql: string, params: any[] = []): any[] {
  if (!db) throw new Error('DB not initialized')
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject())
  }
  stmt.free()
  return results
}

export function queryOne(sql: string, params: any[] = []): any | null {
  const results = queryAll(sql, params)
  return results.length > 0 ? results[0] : null
}

export function insert(sql: string, params: any[] = []): number {
  if (!db) throw new Error('DB not initialized')
  db.run(sql, params)
  // 必须在 saveDB() 前获取 last_insert_rowid，export 会重置它
  const stmt = db.prepare('SELECT last_insert_rowid() as id')
  stmt.step()
  const row = stmt.getAsObject() as any
  stmt.free()
  saveDB()
  return row?.id ?? 0
}

export function update(sql: string, params: any[] = []): void {
  if (!db) throw new Error('DB not initialized')
  db.run(sql, params)
  saveDB()
}

export function exec(sql: string): void {
  if (!db) throw new Error('DB not initialized')
  db.run(sql)
  saveDB()
}

export function closeDB(): void {
  if (db) {
    saveDB()
    db.close()
    db = null
  }
}
