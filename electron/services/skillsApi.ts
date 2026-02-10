import axios from 'axios'
import type { Skill } from './database'

// skills.sh 公开 API
const SKILLS_SH_API = 'https://add-skill.vercel.sh/api/skills'

// 本地 API（Electron 环境）
const LOCAL_API_URL = typeof process !== 'undefined' && process.env?.SKILLS_API_URL
  ? process.env.SKILLS_API_URL
  : 'http://127.0.0.1:5612/business/invoke'

// 模拟技能数据（用于浏览器环境演示）
const MOCK_SKILLS: Skill[] = [
  {
    id: 'react-skill-1',
    name: 'react',
    description: 'React component development skill with hooks and patterns',
    author: 'facebook',
    authorAvatar: 'https://avatars.githubusercontent.com/u/69631?v=4',
    stars: 225000,
    forks: 45000,
    githubUrl: 'https://github.com/facebook/react',
    updatedAt: 1769862085,
  },
  {
    id: 'typescript-skill-1',
    name: 'typescript',
    description: 'TypeScript best practices and type definitions',
    author: 'microsoft',
    authorAvatar: 'https://avatars.githubusercontent.com/u/6154722?v=4',
    stars: 98000,
    forks: 12000,
    githubUrl: 'https://github.com/microsoft/TypeScript',
    updatedAt: 1768794665,
  },
  {
    id: 'testing-skill-1',
    name: 'testing',
    description: 'Testing patterns for React and Node.js applications',
    author: 'testing-library',
    authorAvatar: 'https://avatars.githubusercontent.com/u/49996085?v=4',
    stars: 45000,
    forks: 5000,
    githubUrl: 'https://github.com/testing-library/react-testing-library',
    updatedAt: 1767786062,
  },
  {
    id: 'design-skill-1',
    name: 'design',
    description: 'UI/UX design patterns and component libraries',
    author: 'vercel',
    authorAvatar: 'https://avatars.githubusercontent.com/u/14985020?v=4',
    stars: 32000,
    forks: 8000,
    githubUrl: 'https://github.com/vercel/design',
    updatedAt: 1769944872,
  },
  {
    id: 'git-skill-1',
    name: 'git',
    description: 'Git workflow and version control best practices',
    author: 'git-scm',
    authorAvatar: 'https://avatars.githubusercontent.com/u/18133?v=4',
    stars: 55000,
    forks: 25000,
    githubUrl: 'https://github.com/git/git',
    updatedAt: 1769353274,
  },
  {
    id: 'documentation-skill-1',
    name: 'documentation',
    description: 'Technical writing and documentation standards',
    author: 'readmeio',
    authorAvatar: 'https://avatars.githubusercontent.com/u/12783343?v=4',
    stars: 28000,
    forks: 3000,
    githubUrl: 'https://github.com/readmeio/documentation',
    updatedAt: 1768446084,
  },
  {
    id: 'skill-creator-1',
    name: 'skill-creator',
    description: 'Create or update AgentSkills. Use when designing, structuring, or packaging skills with scripts, references, and assets.',
    author: 'anthropics',
    authorAvatar: 'https://avatars.githubusercontent.com/u/76263028?v=4',
    stars: 65556,
    forks: 6510,
    githubUrl: 'https://github.com/anthropics/skills/tree/main/skills/skill-creator',
    updatedAt: 1770412772,
  },
  {
    id: 'nodejs-skill-1',
    name: 'nodejs',
    description: 'Node.js backend development patterns and best practices',
    author: 'nodejs',
    authorAvatar: 'https://avatars.githubusercontent.com/u/9950313?v=4',
    stars: 105000,
    forks: 28000,
    githubUrl: 'https://github.com/nodejs/node',
    updatedAt: 1770081514,
  },
  {
    id: 'python-skill-1',
    name: 'python',
    description: 'Python development patterns and best practices',
    author: 'python',
    authorAvatar: 'https://avatars.githubusercontent.com/u/1525981?v=4',
    stars: 58000,
    forks: 15000,
    githubUrl: 'https://github.com/python/cpython',
    updatedAt: 1768301084,
  },
  {
    id: 'docker-skill-1',
    name: 'docker',
    description: 'Docker containerization and deployment patterns',
    author: 'docker',
    authorAvatar: 'https://avatars.githubusercontent.com/u/5429470?v=4',
    stars: 72000,
    forks: 18000,
    githubUrl: 'https://github.com/docker/docker-ce',
    updatedAt: 1769922455,
  },
]

export interface SearchSkillsParams {
  page: number
  limit: number
  sortBy: 'stars' | 'forks' | 'updated_at'
  search: string
}

export interface SearchSkillsResponse {
  clientId?: string
  code?: number
  status?: number
  filters?: {
    search: string
    sortBy: string
  }
  pagination?: {
    hasNext: boolean
    hasPrev: boolean
    limit: number
    page: number
    total: number
    totalPages: number
  }
  skills: Skill[]
}

export class SkillsApiService {
  private useLocalApi: boolean
  private mockData: Skill[]

  constructor(useLocalApi: boolean = false) {
    this.useLocalApi = useLocalApi
    this.mockData = MOCK_SKILLS
  }

  /**
   * 搜索模拟数据
   */
  private searchMockData(search: string, limit: number): Skill[] {
    const query = search.toLowerCase().trim()
    if (!query) {
      return this.mockData.slice(0, limit)
    }

    return this.mockData
      .filter(skill =>
        skill.name.toLowerCase().includes(query) ||
        skill.description.toLowerCase().includes(query) ||
        skill.author.toLowerCase().includes(query)
      )
      .slice(0, limit)
  }

  /**
   * 调用技能搜索API
   * 浏览器环境和 Electron 环境都使用真实 API
   */
  async searchSkills(params: SearchSkillsParams): Promise<SearchSkillsResponse> {
    // Electron 环境：使用本地 API
    if (this.useLocalApi) {
      try {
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
          throw new Error(`API返回错误: code=${response.data.code}`)
        }

        return response.data
      } catch (error) {
        if (axios.isAxiosError(error)) {
          console.error('API请求失败:', error.message)
          throw new Error(`API请求失败: ${error.message}`)
        }
        throw error
      }
    }

    // 浏览器环境：使用 skills.sh API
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
