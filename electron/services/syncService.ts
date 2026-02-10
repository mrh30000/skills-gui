import { getDatabaseService } from './database'
import { getSkillsApiService } from './skillsApi'

export interface SyncOptions {
  search?: string
  sortBy?: 'stars' | 'forks' | 'updated_at'
  maxPages?: number
}

export interface SyncResult {
  success: boolean
  totalFetched: number
  inserted: number
  updated: number
  error?: string
}

/**
 * 同步服务：从API获取技能数据并存入数据库（去重）
 */
export class SyncService {
  private db = getDatabaseService()
  private api = getSkillsApiService()

  /**
   * 执行同步操作
   */
  async sync(options: SyncOptions = {}): Promise<SyncResult> {
    const {
      search = '',
      sortBy = 'stars',
      maxPages = 10,
    } = options

    try {
      console.log('开始同步技能数据...')

      // 1. 初始化数据库（如果尚未初始化）
      await this.db.initialize()

      // 2. 从API获取数据
      const skills = await this.api.fetchAllPages(search, sortBy, maxPages)

      if (skills.length === 0) {
        return {
          success: true,
          totalFetched: 0,
          inserted: 0,
          updated: 0,
        }
      }

      // 3. 批量插入/更新到数据库（自动去重）
      const { inserted, updated } = await this.db.upsertSkills(skills)

      console.log('同步完成!')
      return {
        success: true,
        totalFetched: skills.length,
        inserted,
        updated,
      }
    } catch (error) {
      console.error('同步失败:', error)
      return {
        success: false,
        totalFetched: 0,
        inserted: 0,
        updated: 0,
        error: error instanceof Error ? error.message : '未知错误',
      }
    }
  }

  /**
   * 从数据库搜索技能
   */
  async searchFromDatabase(params: {
    search?: string
    sortBy?: 'stars' | 'forks' | 'updated_at'
    page?: number
    limit?: number
  }) {
    const { search = '', sortBy = 'stars', page = 1, limit = 12 } = params
    const offset = (page - 1) * limit

    const result = await this.db.searchSkills({
      search,
      sortBy,
      limit,
      offset,
    })

    const totalPages = Math.ceil(result.total / limit)

    return {
      skills: result.skills,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    }
  }

  /**
   * 获取统计信息
   */
  async getStats() {
    return await this.db.getStats()
  }
}

// 单例模式
let syncInstance: SyncService | null = null

export function getSyncService(): SyncService {
  if (!syncInstance) {
    syncInstance = new SyncService()
  }
  return syncInstance
}
