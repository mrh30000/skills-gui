import Database from 'better-sqlite3'
import type { Skill } from '../../shared/types'
import type { IDatabase } from './types'
import * as path from 'path'
import * as os from 'os'
import * as fs from 'fs'

export class SQLiteDatabase implements IDatabase {
  private db: Database.Database

  constructor(dbPath?: string) {
    // 默认数据库路径：用户目录/.skills-gui/skills.db
    const defaultPath = path.join(os.homedir(), '.skills-gui', 'skills.db')
    const finalPath = dbPath || defaultPath

    // 确保目录存在
    const dir = path.dirname(finalPath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }

    this.db = new Database(finalPath)
    console.log(`SQLite 数据库路径: ${finalPath}`)
  }

  /**
   * 初始化数据库表
   */
  async initialize(): Promise<void> {
    try {
      // 创建技能表
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS skills (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          author TEXT NOT NULL,
          author_avatar TEXT,
          branch TEXT,
          forks INTEGER DEFAULT 0,
          github_url TEXT NOT NULL,
          path TEXT,
          stars INTEGER DEFAULT 0,
          updated_at INTEGER NOT NULL,
          created_at INTEGER DEFAULT (strftime('%s', 'now')),
          last_synced_at INTEGER DEFAULT (strftime('%s', 'now'))
        )
      `)

      // 创建索引
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_skills_author ON skills(author);
        CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);
        CREATE INDEX IF NOT EXISTS idx_skills_stars ON skills(stars DESC);
        CREATE INDEX IF NOT EXISTS idx_skills_updated_at ON skills(updated_at DESC);
      `)

      console.log('SQLite 数据库表初始化成功')
    } catch (error) {
      console.error('SQLite 数据库初始化失败:', error)
      throw error
    }
  }

  /**
   * 批量插入或更新技能（去重）
   */
  async upsertSkills(skills: Skill[]): Promise<{ inserted: number; updated: number }> {
    if (skills.length === 0) {
      return { inserted: 0, updated: 0 }
    }

    let inserted = 0
    let updated = 0

    try {
      const insert = this.db.prepare(`
        INSERT INTO skills (
          id, name, description, author, author_avatar,
          branch, forks, github_url, path, stars, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          description = excluded.description,
          author = excluded.author,
          author_avatar = excluded.author_avatar,
          branch = excluded.branch,
          forks = excluded.forks,
          github_url = excluded.github_url,
          path = excluded.path,
          stars = excluded.stars,
          updated_at = excluded.updated_at,
          last_synced_at = strftime('%s', 'now')
      `)

      const transaction = this.db.transaction((skillsList: Skill[]) => {
        for (const skill of skillsList) {
          const changes = insert.run(
            skill.id,
            skill.name,
            skill.description,
            skill.author,
            skill.authorAvatar,
            skill.branch || null,
            skill.forks,
            skill.githubUrl,
            skill.path || null,
            skill.stars,
            skill.updatedAt
          )

          if (changes.changes > 0) {
            // SQLite 的 changes 在 INSERT 时为 1，UPDATE 时也为 1
            // 需要通过检查是否存在来判断是插入还是更新
            const existing = this.db.prepare('SELECT id FROM skills WHERE id = ?').get(skill.id)
            if (existing) {
              updated++
            } else {
              inserted++
            }
          }
        }
      })

      transaction(skills)

      console.log(`SQLite 同步完成: ${inserted} 条新增, ${updated} 条更新`)
      return { inserted, updated }
    } catch (error) {
      console.error('SQLite 批量插入技能失败:', error)
      throw error
    }
  }

  /**
   * 搜索技能
   */
  async searchSkills(params: {
    search?: string
    sortBy?: 'stars' | 'forks' | 'updated_at'
    limit?: number
    offset?: number
  }): Promise<{ skills: Skill[]; total: number }> {
    const { search = '', sortBy = 'stars', limit = 12, offset = 0 } = params

    try {
      let whereClause = 'WHERE 1=1'
      const queryParams: any[] = []

      if (search.trim()) {
        whereClause += ` AND (
          name LIKE ? OR
          description LIKE ? OR
          author LIKE ?
        )`
        const searchPattern = `%${search}%`
        queryParams.push(searchPattern, searchPattern, searchPattern)
      }

      // 获取总数
      const countStmt = this.db.prepare(`SELECT COUNT(*) as total FROM skills ${whereClause}`)
      const countResult = countStmt.get(...queryParams) as { total: number }
      const total = countResult.total

      // 获取数据
      const orderByMap = {
        stars: 'stars DESC',
        forks: 'forks DESC',
        updated_at: 'updated_at DESC',
      }

      const dataStmt = this.db.prepare(`
        SELECT
          id, name, description, author, author_avatar as authorAvatar,
          branch, forks, github_url as githubUrl, path, stars, updated_at as updatedAt
        FROM skills
        ${whereClause}
        ORDER BY ${orderByMap[sortBy]}
        LIMIT ? OFFSET ?
      `)

      const skills = dataStmt.all(...queryParams, limit, offset) as Skill[]

      return { skills, total }
    } catch (error) {
      console.error('SQLite 搜索技能失败:', error)
      throw error
    }
  }

  /**
   * 获取数据库统计信息
   */
  async getStats(): Promise<{
    totalSkills: number
    totalAuthors: number
    lastSyncedAt: Date | null
  }> {
    try {
      const result = this.db.prepare(`
        SELECT
          COUNT(*) as total_skills,
          COUNT(DISTINCT author) as total_authors,
          MAX(last_synced_at) as last_synced_at
        FROM skills
      `).get() as {
        total_skills: number
        total_authors: number
        last_synced_at: number | null
      }

      return {
        totalSkills: result.total_skills,
        totalAuthors: result.total_authors,
        lastSyncedAt: result.last_synced_at ? new Date(result.last_synced_at * 1000) : null,
      }
    } catch (error) {
      console.error('SQLite 获取统计信息失败:', error)
      throw error
    }
  }

  /**
   * 关闭数据库连接
   */
  async close(): Promise<void> {
    this.db.close()
  }
}
