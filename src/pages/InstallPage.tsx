import { useState } from 'react'
import { Download, Loader2, Check, AlertCircle, Terminal } from 'lucide-react'
import { isElectron } from '../lib/utils'
import { useToast } from '../components/Toast'

const AGENTS = [
  { id: 'claude-code', name: 'Claude Code', icon: '🤖' },
  { id: 'cursor', name: 'Cursor', icon: '⚡' },
  { id: 'github-copilot', name: 'GitHub Copilot', icon: '🐙' },
  { id: 'codex', name: 'Codex', icon: '🧠' },
  { id: 'gemini-cli', name: 'Gemini CLI', icon: '♊' },
  { id: 'amp', name: 'Amp', icon: '🔌' },
  { id: 'opencode', name: 'OpenCode', icon: '📝' },
  { id: 'windsurf', name: 'Windsurf', icon: '🏄' },
]

export default function InstallPage() {
  const [source, setSource] = useState('')
  const [selectedAgents, setSelectedAgents] = useState<string[]>([])
  const [isGlobal, setIsGlobal] = useState(true)
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const { showToast } = useToast()

  const toggleAgent = (agentId: string) => {
    setSelectedAgents((prev) =>
      prev.includes(agentId)
        ? prev.filter((id) => id !== agentId)
        : [...prev, agentId]
    )
  }

  const selectAllAgents = () => {
    if (selectedAgents.length === AGENTS.length) {
      setSelectedAgents([])
    } else {
      setSelectedAgents(AGENTS.map((a) => a.id))
    }
  }

  const handleInstallInTerminal = async () => {
    if (!source.trim()) return

    if (!isElectron) {
      showToast(`请使用命令安装：npx skills add ${source.trim()}`, 'info')
      return
    }

    // 构建命令
    let command = `npx skills add ${source.trim()}`
    if (isGlobal) {
      command += ' -g'
    }
    if (selectedAgents.length > 0) {
      command += ` -a ${selectedAgents.join(' ')}`
    }

    // 在终端中执行
    const result = await window.electronAPI?.shell.openTerminal(command)

    if (result?.success) {
      showToast('已在终端中打开并执行安装命令', 'success')
      setOutput(`命令已执行：${command}`)
      setStatus('success')
    } else {
      showToast(`打开终端失败：${result?.error}`, 'error')
      setStatus('error')
    }
  }

  const handleInstall = async () => {
    if (!source.trim()) return

    if (!isElectron) {
      showToast(`请使用命令安装：npx skills add ${source.trim()}`, 'info')
      return
    }

    setLoading(true)
    setOutput('')
    setStatus('idle')

    try {
      const result = await window.electronAPI?.skills.add(source, {
        global: isGlobal,
        agents: selectedAgents.length > 0 ? selectedAgents : undefined,
      })

      setOutput(result?.stdout || result?.stderr || '安装完成')
      setStatus(result?.code === 0 ? 'success' : 'error')

      if (result?.code === 0) {
        showToast('安装成功', 'success')
      }
    } catch (error) {
      setOutput(`错误：${error}`)
      setStatus('error')
      showToast('安装失败', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold">安装技能</h1>
        <p className="text-muted mt-1">从 GitHub 仓库或 URL 安装技能包</p>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl">
          {/* Source Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">技能来源</label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="owner/repo 或 https://github.com/..."
              className="input-field"
            />
            <p className="text-muted text-xs mt-2">
              示例：vercel-labs/agent-skills, anthropics/skills, https://github.com/user/repo
            </p>
          </div>

          {/* Scope Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">安装范围</label>
            <div className="flex gap-4">
              <button
                onClick={() => setIsGlobal(true)}
                className={`flex-1 p-4 rounded-lg border transition-all ${
                  isGlobal
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card hover:bg-card-hover'
                }`}
              >
                <div className="font-medium">全局安装</div>
                <div className="text-xs text-muted mt-1">安装到用户目录 (~/.agents)</div>
              </button>
              <button
                onClick={() => setIsGlobal(false)}
                className={`flex-1 p-4 rounded-lg border transition-all ${
                  !isGlobal
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card hover:bg-card-hover'
                }`}
              >
                <div className="font-medium">项目安装</div>
                <div className="text-xs text-muted mt-1">安装到当前项目目录</div>
              </button>
            </div>
          </div>

          {/* Agent Selection */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium">选择代理 (可选)</label>
              <button
                onClick={selectAllAgents}
                className="text-xs text-primary hover:underline"
              >
                {selectedAgents.length === AGENTS.length ? '取消全选' : '全选'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AGENTS.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => toggleAgent(agent.id)}
                  className={`p-3 rounded-lg border text-sm transition-all ${
                    selectedAgents.includes(agent.id)
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card hover:bg-card-hover'
                  }`}
                >
                  <span className="mr-2">{agent.icon}</span>
                  {agent.name}
                </button>
              ))}
            </div>
            <p className="text-muted text-xs mt-2">
              不选择则安装到所有支持的代理
            </p>
          </div>

          {/* Install Buttons */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={handleInstallInTerminal}
              disabled={!source.trim()}
              className="flex-1 btn-primary py-3 flex items-center justify-center gap-2 text-lg disabled:opacity-50"
            >
              <Terminal size={20} />
              在终端中执行
            </button>
            <button
              onClick={handleInstall}
              disabled={loading || !source.trim()}
              className="flex-1 btn-secondary py-3 flex items-center justify-center gap-2 text-lg disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="spinner" size={20} />
              ) : (
                <Download size={20} />
              )}
              安装技能
            </button>
          </div>

          {/* Output */}
          {output && (
            <div className={`mt-6 rounded-lg border ${
              status === 'success' ? 'border-success/30 bg-success/5' :
              status === 'error' ? 'border-error/30 bg-error/5' :
              'border-border bg-card'
            }`}>
              <div className={`flex items-center gap-2 px-4 py-2 border-b ${
                status === 'success' ? 'border-success/30' :
                status === 'error' ? 'border-error/30' :
                'border-border'
              }`}>
                {status === 'success' ? (
                  <Check className="text-success" size={16} />
                ) : status === 'error' ? (
                  <AlertCircle className="text-error" size={16} />
                ) : null}
                <span className={`text-sm font-medium ${
                  status === 'success' ? 'text-success' :
                  status === 'error' ? 'text-error' :
                  'text-foreground'
                }`}>
                  {status === 'success' ? '安装成功' : status === 'error' ? '安装失败' : '输出'}
                </span>
              </div>
              <pre className="terminal-output p-4 max-h-64 overflow-auto text-sm">
                {output}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
