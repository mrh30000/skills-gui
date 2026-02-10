import { useState, useEffect } from 'react'
import { Package, Trash2, FolderOpen, Loader2, RefreshCw } from 'lucide-react'

interface InstalledSkill {
  name: string
  path: string
  agent: string
  scope: 'global' | 'local'
}

export default function InstalledPage() {
  const [skills, setSkills] = useState<InstalledSkill[]>([])
  const [loading, setLoading] = useState(true)
  const [removing, setRemoving] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [filter, setFilter] = useState<'all' | 'global' | 'local'>('all')

  const loadSkills = async () => {
    setLoading(true)
    try {
      const result = await window.electronAPI?.skills.list()
      if (result?.skills) {
        setSkills(result.skills)
      }
    } catch (error) {
      console.error('Failed to load skills:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSkills()
  }, [])

  const handleRemove = async (skill: InstalledSkill) => {
    if (!confirm(`确定要删除技能 "${skill.name}" 吗？`)) return

    setRemoving(skill.name)
    setMessage(null)

    try {
      const result = await window.electronAPI?.skills.remove(skill.name, {
        global: skill.scope === 'global',
      })

      if (result?.code === 0) {
        setMessage({ type: 'success', text: `✓ 已删除 ${skill.name}` })
        loadSkills()
      } else {
        setMessage({ type: 'error', text: `删除失败: ${result?.stderr || '未知错误'}` })
      }
    } catch (error) {
      setMessage({ type: 'error', text: `删除失败: ${error}` })
    } finally {
      setRemoving(null)
    }
  }

  const openFolder = (path: string) => {
    window.electronAPI?.shell.openPath(path)
  }

  const filteredSkills = skills.filter((skill) => {
    if (filter === 'all') return true
    return skill.scope === filter
  })

  const groupedByAgent = filteredSkills.reduce((acc, skill) => {
    if (!acc[skill.agent]) {
      acc[skill.agent] = []
    }
    acc[skill.agent].push(skill)
    return acc
  }, {} as Record<string, InstalledSkill[]>)

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">已安装的技能</h1>
            <p className="text-muted mt-1">管理你安装的 AI 代理技能</p>
          </div>
          <button
            onClick={loadSkills}
            disabled={loading}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw size={16} className={loading ? 'spinner' : ''} />
            刷新
          </button>
        </div>

        {/* Filter */}
        <div className="flex gap-2 mt-4">
          {(['all', 'global', 'local'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm transition-all ${
                filter === f
                  ? 'bg-primary text-white'
                  : 'bg-card hover:bg-card-hover border border-border'
              }`}
            >
              {f === 'all' ? '全部' : f === 'global' ? '全局' : '项目'}
              {f !== 'all' && (
                <span className="ml-1 text-xs opacity-70">
                  ({skills.filter((s) => s.scope === f).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Message */}
        {message && (
          <div className={`mt-4 p-3 rounded-lg ${
            message.type === 'success' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
          }`}>
            {message.text}
          </div>
        )}
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="spinner text-primary" size={32} />
          </div>
        ) : filteredSkills.length === 0 ? (
          <div className="text-center py-16">
            <Package className="mx-auto text-muted mb-4" size={48} />
            <p className="text-muted text-lg">暂无已安装的技能</p>
            <p className="text-muted/50 text-sm mt-2">使用搜索或安装页面添加技能</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedByAgent).map(([agent, agentSkills]) => (
              <div key={agent}>
                <h2 className="text-sm font-medium text-muted mb-3 uppercase tracking-wider">
                  {agent} ({agentSkills.length})
                </h2>
                <div className="space-y-2">
                  {agentSkills.map((skill) => (
                    <div
                      key={`${skill.name}-${skill.agent}-${skill.scope}`}
                      className="flex items-center justify-between bg-card border border-border rounded-lg p-4 hover:bg-card-hover transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Package className="text-primary" size={20} />
                        </div>
                        <div>
                          <div className="font-medium">{skill.name}</div>
                          <div className="text-xs text-muted truncate max-w-md">{skill.path}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          skill.scope === 'global'
                            ? 'bg-primary/10 text-primary'
                            : 'bg-warning/10 text-warning'
                        }`}>
                          {skill.scope === 'global' ? '全局' : '项目'}
                        </span>

                        <button
                          onClick={() => openFolder(skill.path)}
                          className="p-2 hover:bg-background rounded-lg transition-colors"
                          title="打开文件夹"
                        >
                          <FolderOpen size={16} className="text-muted" />
                        </button>

                        <button
                          onClick={() => handleRemove(skill)}
                          disabled={removing === skill.name}
                          className="p-2 hover:bg-error/10 rounded-lg transition-colors text-muted hover:text-error"
                          title="删除"
                        >
                          {removing === skill.name ? (
                            <Loader2 className="spinner" size={16} />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
