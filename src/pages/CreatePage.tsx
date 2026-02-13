import { useState } from 'react'
import { Plus, FolderOpen, Check, Loader2, FileText } from 'lucide-react'
import { isElectron, openPath } from '../lib/utils'
import { useToast } from '../components/Toast'

export default function CreatePage() {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string; path?: string } | null>(null)
  const { showToast } = useToast()

  const handleCreate = async () => {
    if (!name.trim()) return

    if (!isElectron) {
      showToast(`请使用命令创建: npx skills init ${name.trim()}`, 'info')
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const response = await window.electronAPI?.skills.init(name.trim())
      
      if (response?.code === 0) {
        setResult({
          success: true,
          message: `技能 "${name}" 创建成功！`,
          path: response.path,
        })
        setName('')
        showToast(`技能 "${name}" 创建成功`, 'success')
      } else {
        setResult({
          success: false,
          message: response?.stderr || response?.stdout || '创建失败',
        })
        showToast('技能创建失败', 'error')
      }
    } catch (error) {
      setResult({
        success: false,
        message: `错误: ${error}`,
      })
      showToast('技能创建失败', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold">创建技能</h1>
        <p className="text-muted mt-1">初始化一个新的技能模板</p>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl">
          {/* Name Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">技能名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
              placeholder="my-awesome-skill"
              className="input-field"
            />
            <p className="text-muted text-xs mt-2">
              只能包含小写字母、数字和连字符
            </p>
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreate}
            disabled={loading || !name.trim()}
            className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-lg disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="spinner" size={20} />
                创建中...
              </>
            ) : (
              <>
                <Plus size={20} />
                创建技能
              </>
            )}
          </button>

          {/* Result */}
          {result && (
            <div className={`mt-6 rounded-lg border p-6 ${
              result.success
                ? 'border-success/30 bg-success/5'
                : 'border-error/30 bg-error/5'
            }`}>
              <div className="flex items-start gap-3">
                {result.success ? (
                  <Check className="text-success mt-0.5" size={20} />
                ) : (
                  <Plus className="text-error rotate-45 mt-0.5" size={20} />
                )}
                <div className="flex-1">
                  <div className={`font-medium ${result.success ? 'text-success' : 'text-error'}`}>
                    {result.message}
                  </div>
                  
                  {result.success && result.path && (
                    <>
                      <p className="text-muted text-sm mt-2">创建位置: {result.path}</p>
                      
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => openPath(result.path!)}
                          className="btn-secondary flex items-center gap-2"
                        >
                          <FolderOpen size={16} />
                          打开文件夹
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Template Preview */}
          <div className="mt-8">
            <h3 className="text-lg font-medium mb-4">技能模板预览</h3>
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-card-hover">
                <FileText size={16} className="text-muted" />
                <span className="text-sm font-mono">SKILL.md</span>
              </div>
              <pre className="terminal-output p-4 text-sm overflow-auto">
{`---
name: ${name || 'my-skill'}
description: A brief description of what this skill does
---

# ${name || 'my-skill'}

Instructions for the agent to follow when this skill is activated.

## When to use

Describe when this skill should be used.

## Instructions

1. First step
2. Second step
3. Additional steps as needed`}
              </pre>
            </div>
          </div>

          {/* Help */}
          <div className="mt-8 p-4 rounded-lg bg-card border border-border">
            <h4 className="font-medium mb-2">下一步</h4>
            <ol className="text-sm text-muted space-y-2 list-decimal list-inside">
              <li>编辑 SKILL.md 文件定义技能指令</li>
              <li>更新 frontmatter 中的 name 和 description</li>
              <li>推送到 GitHub 仓库</li>
              <li>使用 <code className="bg-background px-1 rounded">npx skills add owner/repo</code> 分享</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}
