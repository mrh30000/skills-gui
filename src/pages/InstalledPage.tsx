import { useState, useEffect, useCallback } from 'react'
import { Package, Trash2, FolderOpen, Loader2, RefreshCw } from 'lucide-react'
import { isElectron, openPath } from '../lib/utils'
import { useToast } from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'
import { SkillListSkeleton } from '../components/SkeletonLoader'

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
  const [filter, setFilter] = useState<'all' | 'global' | 'local'>('all')
  const [confirmTarget, setConfirmTarget] = useState<InstalledSkill | null>(null)
  const { showToast } = useToast()

  const loadSkills = useCallback(async () => {
    if (!isElectron) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const result = await window.electronAPI?.skills.list()
      if (result?.skills) {
        setSkills(result.skills)
      }
    } catch (error) {
      console.error('Failed to load skills:', error)
      showToast('加载已安装技能失败', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadSkills()
  }, [loadSkills])

  const handleRemove = async (skill: InstalledSkill) => {
    setConfirmTarget(null)
    setRemoving(skill.name)

    try {
      const result = await window.electronAPI?.skills.remove(skill.name, {
        global: skill.scope === 'global',
      })

      if (result?.code === 0) {
        showToast(`已删除 ${skill.name}`, 'success')
        loadSkills()
      } else {
        showToast(`删除失败: ${result?.stderr || '未知错误'}`, 'error')
      }
    } catch (error) {
      showToast(`删除失败: ${error}`, 'error')
    } finally {
      setRemoving(null)
    }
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
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <SkillListSkeleton count={5} />
        ) : !isElectron ? (
          <div className="text-center py-16">
            <Package className="mx-auto text-muted mb-4" size={48} />
            <p className="text-muted text-lg">浏览器模式不支持查看已安装技能</p>
            <p className="text-muted/50 text-sm mt-2">请在 Electron 桌面端使用此功能</p>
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
                          onClick={() => openPath(skill.path)}
                          className="p-2 hover:bg-background rounded-lg transition-colors"
                          title="打开文件夹"
                        >
                          <FolderOpen size={16} className="text-muted" />
                        </button>

                        <button
                          onClick={() => setConfirmTarget(skill)}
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

      {/* 删除确认对话框 */}
      <ConfirmDialog
        open={confirmTarget !== null}
        title="删除技能"
        message={`确定要删除技能 "${confirmTarget?.name}" 吗？此操作不可撤销。`}
        confirmText="删除"
        cancelText="取消"
        variant="danger"
        onConfirm={() => confirmTarget && handleRemove(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  )
}
