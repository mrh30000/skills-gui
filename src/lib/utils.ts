/**
 * 公共工具函数
 */

/** 检查是否在 Electron 环境中 */
export const isElectron =
  typeof window !== 'undefined' && typeof window.electronAPI !== 'undefined'

/** 格式化数字（1000+ 显示为 1.0K，1000000+ 显示为 1.0M） */
export function formatNumber(num: number): string {
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1) + 'M'
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1) + 'K'
  }
  return num.toString()
}

/** 格式化时间戳为相对时间（支持秒级和毫秒级时间戳） */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return '刚刚'
  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '昨天'
  if (diffDays < 7) return `${diffDays} 天前`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} 周前`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} 月前`
  return `${Math.floor(diffDays / 365)} 年前`
}

/** 安全地在外部浏览器中打开 URL（兼容 Electron 和浏览器环境） */
export function openExternal(url: string): void {
  if (isElectron) {
    window.electronAPI?.shell.openExternal(url)
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

/** 安全地打开文件路径（仅 Electron 环境） */
export function openPath(filePath: string): void {
  if (isElectron) {
    window.electronAPI?.shell.openPath(filePath)
  }
}

/** 合并 CSS 类名（过滤掉 falsy 值） */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

/** API 基础 URL */
export const API_BASE_URL = 'https://add-skill.vercel.sh/api'
