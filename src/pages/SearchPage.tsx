import { useState, useEffect, useCallback } from 'react'
import { Search, Star, GitFork, Download, ExternalLink, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Skill } from '../shared/types'
import { isElectron, formatNumber, formatDate, openExternal, API_BASE_URL } from '../lib/utils'
import { useToast } from '../components/Toast'
import Avatar from '../components/Avatar'
import InstallDialog from '../components/InstallDialog'
import '../shared/electron-api'

interface Pagination {
  hasNext: boolean
  hasPrev: boolean
  page: number
  totalPages: number
  total: number
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [installing, setInstalling] = useState<string | null>(null)
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null)
  const [showInstallDialog, setShowInstallDialog] = useState(false)
  const { showToast } = useToast()

  const LIMIT = 12

  const popularQueries = ['react', 'typescript', 'testing', 'design', 'git', 'documentation']

  const handleSearch = useCallback(async (searchQuery?: string, page: number = 1) => {
    const q = searchQuery ?? query

    setLoading(true)
    setSearched(true)

    try {
      let result: { skills: Skill[]; pagination?: Pagination } | null = null

      if (isElectron) {
        const apiResult = await window.electronAPI?.skills.search(q, page, LIMIT)
        if (apiResult) {
          result = { skills: apiResult.skills, pagination: (apiResult as unknown as { pagination?: Pagination }).pagination }
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/skills`, {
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
      showToast('搜索失败，请稍后重试', 'error')
    } finally {
      setLoading(false)
    }
  }, [query, showToast])

  // 页面加载时自动获取默认列表
  useEffect(() => {
    handleSearch('', 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handlePageChange = (page: number) => {
    handleSearch(undefined, page)
  }

  const handleInstall = async (skill: Skill) => {
    const match = skill.githubUrl.match(/github\.com\/([^/]+\/[^/]+)/)
    if (!match) {
      showToast('Invalid GitHub URL', 'error')
      return
    }

    const source = `${match[1]}@${skill.name}`
    setSelectedSkill({ ...skill, source })
    setShowInstallDialog(true)
  }

  const handleConfirmInstall = async (global: boolean, customPath?: string) => {
    if (!selectedSkill) return

    setInstalling(selectedSkill.id)
    setShowInstallDialog(false)

    try {
      if (!isElectron) {
        showToast(`请使用命令安装：npx skills add ${selectedSkill.source}`, 'info')
        setInstalling(null)
        setSelectedSkill(null)
        return
      }

      const result = await window.electronAPI?.skills.add(selectedSkill.source, {
        global,
        // 如果有自定义路径，传递到 options
      })

      if (result?.code === 0) {
        showToast(`已安装 ${selectedSkill.name}`, 'success')
      } else {
        showToast(`安装失败：${result?.stderr || '未知错误'}`, 'error')
      }
    } catch (error) {
      showToast(`安装失败：${error}`, 'error')
    } finally {
      setInstalling(null)
      setSelectedSkill(null)
    }
  }

  const handleCancelInstall = () => {
    setShowInstallDialog(false)
    setSelectedSkill(null)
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
            placeholder="搜索技能... 例如：react, testing, design"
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
                    <Avatar
                      src={skill.authorAvatar}
                      alt={skill.author}
                      size={40}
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
                      onClick={() => openExternal(skill.githubUrl)}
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

      {/* Install Dialog */}
      {selectedSkill && (
        <InstallDialog
          open={showInstallDialog}
          skillName={selectedSkill.name}
          githubUrl={selectedSkill.githubUrl}
          source={selectedSkill.source!}
          onConfirm={handleConfirmInstall}
          onCancel={handleCancelInstall}
        />
      )}
    </div>
  )
}
