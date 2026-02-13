import type { IDatabase, DatabaseConfig } from './types'
import { SQLiteDatabase } from './sqlite'
import { PostgreSQLDatabase } from './postgresql'

/**
 * 数据库工厂 - 根据配置创建对应的数据库实例
 */
export function createDatabase(config?: DatabaseConfig): IDatabase {
  const dbType = config?.type || process.env.DB_TYPE || 'sqlite'

  console.log(`使用数据库类型: ${dbType}`)

  switch (dbType) {
    case 'sqlite':
      return new SQLiteDatabase(config?.sqlitePath)

    case 'postgresql':
      return new PostgreSQLDatabase({
        host: config?.pgHost,
        port: config?.pgPort,
        database: config?.pgDatabase,
        user: config?.pgUser,
        password: config?.pgPassword,
      })

    default:
      console.warn(`未知的数据库类型: ${dbType}, 使用默认的 SQLite`)
      return new SQLiteDatabase()
  }
}

/**
 * 数据库服务 - 对外统一接口
 */
export class DatabaseService {
  private db: IDatabase

  constructor(config?: DatabaseConfig) {
    this.db = createDatabase(config)
  }

  async initialize(): Promise<void> {
    return this.db.initialize()
  }

  async upsertSkills(skills: any[]): Promise<{ inserted: number; updated: number }> {
    return this.db.upsertSkills(skills)
  }

  async searchSkills(params: {
    search?: string
    sortBy?: 'stars' | 'forks' | 'updated_at'
    limit?: number
    offset?: number
  }): Promise<{ skills: any[]; total: number }> {
    return this.db.searchSkills(params)
  }

  async getStats(): Promise<{
    totalSkills: number
    totalAuthors: number
    lastSyncedAt: Date | null
  }> {
    return this.db.getStats()
  }

  async close(): Promise<void> {
    return this.db.close()
  }
}

// 单例模式
let dbInstance: DatabaseService | null = null

export function getDatabaseService(config?: DatabaseConfig): DatabaseService {
  if (!dbInstance) {
    dbInstance = new DatabaseService(config)
  }
  return dbInstance
}

// 导出类型和接口
export type { IDatabase, DatabaseConfig }
