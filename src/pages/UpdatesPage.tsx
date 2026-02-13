import { useState } from 'react'
import { RefreshCw, Download, Check, AlertCircle, Loader2 } from 'lucide-react'
import { isElectron } from '../lib/utils'
import { useToast } from '../components/Toast'

export default function UpdatesPage() {
  const [checking, setChecking] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [checkOutput, setCheckOutput] = useState('')
  const [updateOutput, setUpdateOutput] = useState('')
  const [hasChecked, setHasChecked] = useState(false)
  const [updatesAvailable, setUpdatesAvailable] = useState(0)
  const { showToast } = useToast()

  const handleCheck = async () => {
    if (!isElectron) {
      showToast('浏览器模式不支持检查更新', 'info')
      return
    }

    setChecking(true)
    setCheckOutput('')
    setUpdateOutput('')
    setHasChecked(false)

    try {
      const result = await window.electronAPI?.skills.check()
      setCheckOutput(result?.stdout || result?.stderr || '检查完成')
      setHasChecked(true)

      const updateMatch = result?.stdout?.match(/(\d+) update\(s\) available/)
      setUpdatesAvailable(updateMatch ? parseInt(updateMatch[1]) : 0)
    } catch (error) {
      setCheckOutput(`错误: ${error}`)
      showToast('检查更新失败', 'error')
    } finally {
      setChecking(false)
    }
  }

  const handleUpdate = async () => {
    if (!isElectron) return

    setUpdating(true)
    setUpdateOutput('')

    try {
      const result = await window.electronAPI?.skills.update()
      setUpdateOutput(result?.stdout || result?.stderr || '更新完成')

      if (result?.code === 0) {
        setUpdatesAvailable(0)
        showToast('所有技能已更新到最新版本', 'success')
      }
    } catch (error) {
      setUpdateOutput(`错误: ${error}`)
      showToast('更新失败', 'error')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <header className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold">检查更新</h1>
        <p className="text-muted mt-1">检测并更新已安装的技能到最新版本</p>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl">
          {/* Action Buttons */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={handleCheck}
              disabled={checking || updating}
              className="flex-1 btn-secondary py-3 flex items-center justify-center gap-2"
            >
              {checking ? (
                <Loader2 className="spinner" size={20} />
              ) : (
                <RefreshCw size={20} />
              )}
              检查更新
            </button>

            <button
              onClick={handleUpdate}
              disabled={checking || updating || !hasChecked || updatesAvailable === 0}
              className="flex-1 btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {updating ? (
                <Loader2 className="spinner" size={20} />
              ) : (
                <Download size={20} />
              )}
              更新全部
              {updatesAvailable > 0 && (
                <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
                  {updatesAvailable}
                </span>
              )}
            </button>
          </div>

          {/* Status Card */}
          {hasChecked && !checkOutput.includes('error') && (
            <div className={`rounded-lg border p-6 mb-6 ${
              updatesAvailable > 0
                ? 'border-warning/30 bg-warning/5'
                : 'border-success/30 bg-success/5'
            }`}>
              <div className="flex items-center gap-3">
                {updatesAvailable > 0 ? (
                  <>
                    <AlertCircle className="text-warning" size={24} />
                    <div>
                      <div className="font-medium text-warning">
                        {updatesAvailable} 个技能有可用更新
                      </div>
                      <div className="text-sm text-muted">
                        点击"更新全部"按钮升级到最新版本
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <Check className="text-success" size={24} />
                    <div>
                      <div className="font-medium text-success">所有技能已是最新版本</div>
                      <div className="text-sm text-muted">无需更新</div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Check Output */}
          {checkOutput && (
            <div className="rounded-lg border border-border bg-card mb-6">
              <div className="px-4 py-2 border-b border-border">
                <span className="text-sm font-medium">检查结果</span>
              </div>
              <pre className="terminal-output p-4 max-h-48 overflow-auto text-sm">
                {checkOutput}
              </pre>
            </div>
          )}

          {/* Update Output */}
          {updateOutput && (
            <div className="rounded-lg border border-border bg-card">
              <div className="px-4 py-2 border-b border-border">
                <span className="text-sm font-medium">更新日志</span>
              </div>
              <pre className="terminal-output p-4 max-h-64 overflow-auto text-sm">
                {updateOutput}
              </pre>
            </div>
          )}

          {/* Help Text */}
          {!hasChecked && !checking && (
            <div className="text-center py-16">
              <RefreshCw className="mx-auto text-muted mb-4" size={48} />
              <p className="text-muted text-lg">点击检查更新查看可用更新</p>
              <p className="text-muted/50 text-sm mt-2">
                更新将从 GitHub 拉取最新版本的技能
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
