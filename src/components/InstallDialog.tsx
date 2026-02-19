import { useState, useEffect, useRef } from 'react'
import { Terminal, FolderOpen } from 'lucide-react'

interface InstallDialogProps {
  open: boolean
  skillName: string
  githubUrl: string
  source: string
  onConfirm: (global: boolean, customPath?: string) => void
  onCancel: () => void
}

export default function InstallDialog({
  open,
  skillName,
  githubUrl,
  source,
  onConfirm,
  onCancel,
}: InstallDialogProps) {
  const [installScope, setInstallScope] = useState<'global' | 'project' | 'custom'>('global')
  const [customPath, setCustomPath] = useState('')
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) {
      cancelRef.current?.focus()
    }
  }, [open])

  // ESC 关闭
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onCancel])

  if (!open) return null

  // 从 source (owner/repo@skill) 解析出 repo 和 skill 名称
  const [repoPart, skillPart] = source.split('@')

  // 构建命令
  let command = `npx skills add https://github.com/${repoPart} --skill ${skillPart}`
  if (installScope === 'global') {
    command += ' -g'
  } else if (installScope === 'project') {
    // 项目安装，不添加特殊参数，默认安装到当前目录
  } else if (installScope === 'custom' && customPath) {
    command += ` --target "${customPath}"`
  }

  const handleSelectFolder = async () => {
    const result = await window.electronAPI?.shell.selectFolder()
    if (!result?.canceled && result?.path) {
      setCustomPath(result.path)
      setInstallScope('custom')
    }
  }

  const handleConfirm = () => {
    // 在终端中打开并执行命令
    const cwd = installScope === 'custom' ? customPath : undefined
    window.electronAPI?.shell.openTerminal(command, cwd).then((result) => {
      if (result?.success) {
        onConfirm(installScope === 'global', installScope === 'custom' ? customPath : undefined)
      } else {
        console.error('Failed to open terminal:', result?.error)
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="relative bg-card border border-border rounded-xl shadow-2xl max-w-lg w-full mx-4 p-6 animate-in">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
            <Terminal className="text-primary" size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-lg">安装技能</h3>
            <p className="text-muted text-sm">{skillName}</p>
          </div>
        </div>

        {/* Command Preview */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">执行命令</label>
          <div className="terminal-output p-3 rounded-lg border border-border flex items-center gap-2">
            <Terminal className="text-muted shrink-0" size={16} />
            <code className="text-sm text-foreground overflow-x-auto">
              {command}
            </code>
          </div>
        </div>

        {/* Scope Selection */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">安装位置</label>
          <div className="flex gap-3">
            <button
              onClick={() => setInstallScope('global')}
              className={`flex-1 p-3 rounded-lg border text-sm transition-all ${
                installScope === 'global'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card hover:bg-card-hover'
              }`}
            >
              <div className="font-medium">全局安装</div>
              <div className="text-xs text-muted mt-0.5">~/.agents</div>
            </button>
            <button
              onClick={() => setInstallScope('project')}
              className={`flex-1 p-3 rounded-lg border text-sm transition-all ${
                installScope === 'project'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card hover:bg-card-hover'
              }`}
            >
              <div className="font-medium">项目安装</div>
              <div className="text-xs text-muted mt-0.5">./.agents</div>
            </button>
          </div>

          {/* Custom Path */}
          <div className="mt-3">
            <div className="flex gap-2">
              <button
                onClick={() => setInstallScope('custom')}
                className={`flex-1 p-3 rounded-lg border text-sm transition-all flex items-center justify-center gap-2 ${
                  installScope === 'custom'
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card hover:bg-card-hover'
                }`}
              >
                <FolderOpen size={16} />
                <span>自定义路径</span>
              </button>
              <button
                onClick={handleSelectFolder}
                className="btn-secondary px-4"
                title="选择文件夹"
              >
                <FolderOpen size={16} />
              </button>
            </div>
            {installScope === 'custom' && (
              <input
                type="text"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
                placeholder="输入或选择项目路径"
                className="input-field mt-2 text-sm"
              />
            )}
          </div>
        </div>

        {/* GitHub URL Preview */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">来源</label>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline truncate block"
          >
            {githubUrl}
          </a>
        </div>

        {/* Info text */}
        <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-xs text-muted">
            点击"在终端中执行"将在系统终端中打开并运行安装命令
          </p>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={installScope === 'custom' && !customPath}
            className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Terminal size={16} />
            在终端中执行
          </button>
        </div>
      </div>
    </div>
  )
}
