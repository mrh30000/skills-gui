/**
 * 共享类型定义
 * 用于 Electron 主进程和渲染进程之间共享
 */

export interface Skill {
  id: string
  name: string
  description: string
  author: string
  authorAvatar: string
  stars: number
  forks: number
  githubUrl: string
  branch?: string
  path?: string
  updatedAt: number
}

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
