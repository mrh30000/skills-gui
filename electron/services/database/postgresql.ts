import { Pool } from 'pg'
import type { Skill } from '../../shared/types'
import type { IDatabase } from './types'

export class PostgreSQLDatabase implements IDatabase {
  private pool: Pool

  constructor(config?: {
    host?: string
    port?: number
    database?: string
    user?: string
    password?: string
  }) {
    this.pool = new Pool({
      host: config?.host || process.env.DB_HOST || 'localhost',
      port: config?.port || parseInt(process.env.DB_PORT || '5432'),
      database: config?.database || process.env.DB_NAME || 'skills_db',
      user: config?.user || process.env.DB_USER || 'postgres',
      password: config?.password || process.env.DB_PASSWORD || 'postgres',
    })

    console.log(`PostgreSQL 连接配置: ${config?.host || 'localhost'}:${config?.port || 5432}/${config?.database || 'skills_db'}`)
  }

  /**
   * 初始化数据库表
   */
  async initialize(): Promise<void> {
    const client = await this.pool.connect()
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS skills (
          id VARCHAR(500) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          author VARCHAR(255) NOT NULL,
          author_avatar TEXT,
          branch VARCHAR(100),
          forks INTEGER DEFAULT 0,
          github_url TEXT NOT NULL,
          path TEXT,
          stars INTEGER DEFAULT 0,
          updated_at BIGINT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          last_synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `)

      // 创建索引以提高查询性能
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_skills_author ON skills(author);
        CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);
        CREATE INDEX IF NOT EXISTS idx_skills_stars ON skills(stars DESC);
        CREATE INDEX IF NOT EXISTS idx_skills_updated_at ON skills(updated_at DESC);
      `)

      console.log('PostgreSQL 数据库表初始化成功')
    } catch (error) {
      console.error('PostgreSQL 数据库初始化失败:', error)
      throw error
    } finally {
      client.release()
    }
  }

  /**
   * 批量插入或更新技能（去重）
   */
  async upsertSkills(skills: Skill[]): Promise<{ inserted: number; updated: number }> {
    if (skills.length === 0) {
      return { inserted: 0, updated: 0 }
    }

    const client = await this.pool.connect()
    let inserted = 0
    let updated = 0

    try {
      await client.query('BEGIN')

      for (const skill of skills) {
        const result = await client.query(
          `
          INSERT INTO skills (
            id, name, description, author, author_avatar,
            branch, forks, github_url, path, stars, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            author = EXCLUDED.author,
            author_avatar = EXCLUDED.author_avatar,
            branch = EXCLUDED.branch,
            forks = EXCLUDED.forks,
            github_url = EXCLUDED.github_url,
            path = EXCLUDED.path,
            stars = EXCLUDED.stars,
            updated_at = EXCLUDED.updated_at,
            last_synced_at = CURRENT_TIMESTAMP
          RETURNING (xmax = 0) AS inserted
          `,
          [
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
            skill.updatedAt,
          ]
        )

        if (result.rows[0]?.inserted) {
          inserted++
        } else {
          updated++
        }
      }

      await client.query('COMMIT')
      console.log(`PostgreSQL 同步完成: ${inserted} 条新增, ${updated} 条更新`)
      return { inserted, updated }
    } catch (error) {
      await client.query('ROLLBACK')
      console.error('PostgreSQL 批量插入技能失败:', error)
      throw error
    } finally {
      client.release()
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

    const client = await this.pool.connect()
    try {
      let whereClause = 'WHERE 1=1'
      const queryParams: any[] = []

      if (search.trim()) {
        whereClause += ` AND (
          name ILIKE $${queryParams.length + 1} OR
          description ILIKE $${queryParams.length + 1} OR
          author ILIKE $${queryParams.length + 1}
        )`
        queryParams.push(`%${search}%`)
      }

      // 获取总数
      const countResult = await client.query(
        `SELECT COUNT(*) as total FROM skills ${whereClause}`,
        queryParams
      )
      const total = parseInt(countResult.rows[0].total)

      // 获取数据
      const orderByMap = {
        stars: 'stars DESC',
        forks: 'forks DESC',
        updated_at: 'updated_at DESC',
      }

      const dataResult = await client.query(
        `
        SELECT
          id, name, description, author, author_avatar as "authorAvatar",
          branch, forks, github_url as "githubUrl", path, stars, updated_at as "updatedAt"
        FROM skills
        ${whereClause}
        ORDER BY ${orderByMap[sortBy]}
        LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
        `,
        [...queryParams, limit, offset]
      )

      return {
        skills: dataResult.rows,
        total,
      }
    } catch (error) {
      console.error('PostgreSQL 搜索技能失败:', error)
      throw error
    } finally {
      client.release()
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
    const client = await this.pool.connect()
    try {
      const result = await client.query(`
        SELECT
          COUNT(*) as total_skills,
          COUNT(DISTINCT author) as total_authors,
          MAX(last_synced_at) as last_synced_at
        FROM skills
      `)

      return {
        totalSkills: parseInt(result.rows[0].total_skills),
        totalAuthors: parseInt(result.rows[0].total_authors),
        lastSyncedAt: result.rows[0].last_synced_at,
      }
    } finally {
      client.release()
    }
  }

  /**
   * 关闭数据库连接池
   */
  async close(): Promise<void> {
    await this.pool.end()
  }
}
