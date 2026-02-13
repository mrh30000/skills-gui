import axios from 'axios'
import type { Skill, SearchSkillsParams, SearchSkillsResponse } from '../shared/types'

// skills.sh 公开 API
const SKILLS_SH_API = 'https://add-skill.vercel.sh/api/skills'

// 本地 API（Electron 环境）
const LOCAL_API_URL = typeof process !== 'undefined' && process.env?.SKILLS_API_URL
  ? process.env.SKILLS_API_URL
  : 'http://127.0.0.1:5612/business/invoke'

export class SkillsApiService {
  private useLocalApi: boolean

  constructor(useLocalApi: boolean = false) {
    this.useLocalApi = useLocalApi
  }

  /**
   * 调用技能搜索API
   * 支持本地API和公开API两种模式
   */
  async searchSkills(params: SearchSkillsParams): Promise<SearchSkillsResponse> {
    try {
      // 使用本地 API（如果配置了）
      if (this.useLocalApi) {
        console.log('使用本地 API:', LOCAL_API_URL)
        const response = await axios.post<SearchSkillsResponse>(LOCAL_API_URL, {
          group: 'skillsmp',
          action: 'getSkills',
          params,
        }, {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        })

        if (response.data.code !== 0) {
          throw new Error(`本地API返回错误: code=${response.data.code}`)
        }

        return response.data
      }

      // 使用 skills.sh 公开 API（默认）
      console.log('使用公开 API:', SKILLS_SH_API)
      const response = await axios.post<SearchSkillsResponse>(SKILLS_SH_API, {
        search: params.search,
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
      }, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      })

      return response.data
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('API请求失败:', error.message)
        throw new Error(`API请求失败: ${error.message}`)
      }
      throw error
    }
  }

  /**
   * 批量获取多页技能数据
   */
  async fetchAllPages(
    search: string,
    sortBy: 'stars' | 'forks' | 'updated_at' = 'stars',
    maxPages: number = 10
  ): Promise<Skill[]> {
    const allSkills: Skill[] = []
    let currentPage = 1
    let hasNext = true

    while (hasNext && currentPage <= maxPages) {
      console.log(`正在获取第 ${currentPage} 页...`)

      const result = await this.searchSkills({
        page: currentPage,
        limit: 12,
        sortBy,
        search,
      })

      allSkills.push(...result.skills)
      hasNext = result.pagination?.hasNext ?? false
      currentPage++

      // 避免请求过快
      if (hasNext && currentPage <= maxPages) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }

    console.log(`共获取 ${allSkills.length} 条技能数据`)
    return allSkills
  }
}

// 单例模式
let apiInstance: SkillsApiService | null = null

export function getSkillsApiService(useLocalApi: boolean = false): SkillsApiService {
  if (!apiInstance) {
    apiInstance = new SkillsApiService(useLocalApi)
  }
  return apiInstance
}
