import type { Skill } from '../../shared/types'

/**
 * 数据库接口 - 所有数据库实现必须遵循此接口
 */
export interface IDatabase {
  initialize(): Promise<void>
  upsertSkills(skills: Skill[]): Promise<{ inserted: number; updated: number }>
  searchSkills(params: {
    search?: string
    sortBy?: 'stars' | 'forks' | 'updated_at'
    limit?: number
    offset?: number
  }): Promise<{ skills: Skill[]; total: number }>
  getStats(): Promise<{
    totalSkills: number
    totalAuthors: number
    lastSyncedAt: Date | null
  }>
  close(): Promise<void>
}

/**
 * 数据库配置
 */
export interface DatabaseConfig {
  type: 'sqlite' | 'postgresql'

  // SQLite 配置
  sqlitePath?: string

  // PostgreSQL 配置
  pgHost?: string
  pgPort?: number
  pgDatabase?: string
  pgUser?: string
  pgPassword?: string
}
