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
 * 同步服务：通过IPC与主进程通信，处理数据库操作
 */
export class SyncService {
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

      // 从API获取数据
      const skills = await this.api.fetchAllPages(search, sortBy, maxPages)

      if (skills.length === 0) {
        return {
          success: true,
          totalFetched: 0,
          inserted: 0,
          updated: 0,
        }
      }

      // 通过IPC将数据同步到主进程数据库
      const response = await window.electronAPI.skills.sync({
        search,
        sortBy,
        maxPages,
      })

      if (response.success && response.data) {
        console.log('同步完成!')
        return {
          success: true,
          totalFetched: skills.length,
          inserted: response.data.inserted,
          updated: response.data.updated,
        }
      }

      throw new Error(response.error || '同步失败')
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
   * 从数据库搜索技能（通过IPC）
   */
  async searchFromDatabase(params: {
    search?: string
    sortBy?: 'stars' | 'forks' | 'updated_at'
    page?: number
    limit?: number
  }) {
    const response = await window.electronAPI.skills.searchDb(params)

    if (response.success && response.data) {
      return response.data
    }

    throw new Error(response.error || '搜索失败')
  }

  /**
   * 获取统计信息（通过IPC）
   */
  async getStats() {
    const response = await window.electronAPI.skills.stats()

    if (response.success && response.data) {
      return response.data
    }

    throw new Error(response.error || '获取统计信息失败')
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
