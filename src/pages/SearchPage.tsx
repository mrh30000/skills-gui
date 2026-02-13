import { useState, useEffect } from 'react'
import { Search, Star, GitFork, Download, ExternalLink, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Page } from '../App'
import type { Skill } from '../shared/types'
import '../shared/electron-api'

interface Pagination {
  hasNext: boolean
  hasPrev: boolean
  page: number
  totalPages: number
  total: number
}

interface SearchPageProps {
  onNavigate: (page: Page) => void
}

// 检查是否在 Electron 环境中
const isElectron = typeof window !== 'undefined' && typeof window.electronAPI !== 'undefined'

export default function SearchPage({ onNavigate }: SearchPageProps) {
  const [query, setQuery] = useState('')
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [installing, setInstalling] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  const LIMIT = 12

  // Popular skills for initial display
  const popularQueries = ['react', 'typescript', 'testing', 'design', 'git', 'documentation']

  // 页面加载时自动获取默认列表（空关键词）
  useEffect(() => {
    handleSearch('', 1)
  }, [])

  const handleSearch = async (searchQuery?: string, page: number = 1) => {
    const q = searchQuery ?? query

    setLoading(true)
    setSearched(true)
    setMessage(null)

    try {
      let result: { skills: Skill[]; pagination?: Pagination } | null = null

      if (isElectron) {
        // Electron 环境：使用 IPC 调用
        const apiResult = await window.electronAPI?.skills.search(q, page, LIMIT)
        if (apiResult) {
          result = { skills: apiResult.skills, pagination: apiResult.pagination }
        }
      } else {
        // 浏览器环境：直接调用 API
        const response = await fetch('https://add-skill.vercel.sh/api/skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            search: q,
            page,
            limit: LIMIT,
            sortBy: 'stars',
          }),
        })

        if (response.ok) {
          const data = await response.json()
          result = { skills: data.skills || [], pagination: data.pagination }
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      }

      if (result?.skills) {
        setSkills(result.skills)
        setPagination(result.pagination ?? null)
        setCurrentPage(page)
      } else {
        setSkills([])
        setPagination(null)
      }
    } catch (error) {
      console.error('Search failed:', error)
      setSkills([])
      setPagination(null)
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (page: number) => {
    handleSearch(undefined, page)
  }

  const handleInstall = async (skill: Skill) => {
    setInstalling(skill.id)
    setMessage(null)

    try {
      // Extract owner/repo from githubUrl
      const match = skill.githubUrl.match(/github\.com\/([^/]+\/[^/]+)/)
      if (!match) {
        throw new Error('Invalid GitHub URL')
      }

      const source = `${match[1]}@${skill.name}`

      if (!isElectron) {
        // 浏览器环境：提示用户使用命令行安装
        setMessage({
          type: 'success',
          text: `请使用命令安装: npx skills add ${source}`,
        })
        setInstalling(null)
        return
      }

      const result = await window.electronAPI?.skills.add(source, { global: true })

      if (result?.code === 0) {
        setMessage({ type: 'success', text: `✓ 已安装 ${skill.name}` })
      } else {
        setMessage({ type: 'error', text: `安装失败: ${result?.stderr || '未知错误'}` })
      }
    } catch (error) {
      setMessage({ type: 'error', text: `安装失败: ${error}` })
    } finally {
      setInstalling(null)
    }
  }

  const openGitHub = (url: string) => {
    if (isElectron) {
      window.electronAPI?.shell.openExternal(url)
    } else {
      window.open(url, '_blank')
    }
  }

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K'
    }
    return num.toString()
  }

  const formatDate = (timestamp: number) => {
    // 处理秒级和毫秒级时间戳：如果值小于 10^12，认为是秒级时间戳
    const date = new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return '今天'
    if (diffDays === 1) return '昨天'
    if (diffDays < 7) return `${diffDays} 天前`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} 周前`
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} 月前`
    return `${Math.floor(diffDays / 365)} 年前`
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold mb-4">搜索技能</h1>
        
        {/* Search Box */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="搜索技能... 例如: react, testing, design"
            className="input-field pl-12 pr-24"
          />
          <button
            onClick={() => handleSearch()}
            disabled={loading}
            className="absolute right-2 top-1/2 -translate-y-1/2 btn-primary py-1.5 px-4 disabled:opacity-50"
          >
            {loading ? <Loader2 className="spinner" size={18} /> : '搜索'}
          </button>
        </div>

        {/* Quick Search Tags */}
        {!searched && (
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="text-muted text-sm">热门:</span>
            {popularQueries.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuery(q)
                  handleSearch(q)
                }}
                className="px-3 py-1 bg-card hover:bg-card-hover border border-border rounded-full text-sm transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Message */}
        {message && (
          <div className={`mt-4 p-3 rounded-lg ${
            message.type === 'success' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
          }`}>
            {message.text}
          </div>
        )}
      </header>

      {/* Results */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="spinner text-primary" size={32} />
          </div>
        ) : skills.length > 0 ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="skill-card bg-card border border-border rounded-xl p-5"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={skill.authorAvatar}
                      alt={skill.author}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg truncate">{skill.name}</h3>
                      </div>
                      <p className="text-muted text-sm">by {skill.author}</p>
                    </div>
                  </div>

                  <p className="text-muted mt-3 text-sm line-clamp-2">{skill.description}</p>

                  <div className="flex items-center gap-4 mt-4 text-sm text-muted">
                    <span className="flex items-center gap-1">
                      <Star size={14} />
                      {formatNumber(skill.stars)}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork size={14} />
                      {formatNumber(skill.forks)}
                    </span>
                    <span className="text-xs">更新于 {formatDate(skill.updatedAt)}</span>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleInstall(skill)}
                      disabled={installing === skill.id}
                      className="flex-1 btn-primary flex items-center justify-center gap-2"
                    >
                      {installing === skill.id ? (
                        <Loader2 className="spinner" size={16} />
                      ) : (
                        <Download size={16} />
                      )}
                      安装
                    </button>
                    <button
                      onClick={() => openGitHub(skill.githubUrl)}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <ExternalLink size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6 pb-4">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!pagination.hasPrev || loading}
                  className="btn-secondary p-2 disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>

                {Array.from({ length: Math.min(pagination.totalPages, 7) }, (_, i) => {
                  let page: number
                  const total = pagination.totalPages
                  if (total <= 7) {
                    page = i + 1
                  } else if (currentPage <= 4) {
                    page = i + 1
                  } else if (currentPage >= total - 3) {
                    page = total - 6 + i
                  } else {
                    page = currentPage - 3 + i
                  }
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      disabled={loading}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        page === currentPage
                          ? 'bg-primary text-white'
                          : 'bg-card hover:bg-card-hover border border-border'
                      }`}
                    >
                      {page}
                    </button>
                  )
                })}

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!pagination.hasNext || loading}
                  className="btn-secondary p-2 disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>

                <span className="text-muted text-sm ml-3">
                  {pagination.total} 条结果
                </span>
              </div>
            )}
          </>
        ) : searched ? (
          <div className="text-center py-16">
            <p className="text-muted text-lg">未找到匹配的技能</p>
            <p className="text-muted/50 text-sm mt-2">尝试其他关键词或浏览 skills.sh</p>
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-muted text-lg">搜索发现 AI 代理技能</p>
            <p className="text-muted/50 text-sm mt-2">从超过 1000 个开源技能中探索</p>
          </div>
        )}
      </div>
    </div>
  )
}
