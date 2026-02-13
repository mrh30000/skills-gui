/**
 * Electron API 类型声明
 * 渲染进程可以通过 window.electronAPI 访问主进程功能
 */

import type { Skill } from './types'

export interface SkillInfo {
  name: string
  path: string
  agent: string
  scope: 'global' | 'local'
}

export interface CommandResult {
  stdout: string
  stderr: string
  code: number
}

export interface ElectronAPI {
  skills: {
    search: (query: string, page?: number, limit?: number) => Promise<{ skills: Skill[]; error?: string }>
    searchDb: (params: { search?: string; sortBy?: 'stars' | 'forks' | 'updated_at'; page?: number; limit?: number }) => Promise<{ success: boolean; data?: any; error?: string }>
    sync: (options?: { search?: string; sortBy?: 'stars' | 'forks' | 'updated_at'; maxPages?: number }) => Promise<{ success: boolean; data?: any; error?: string }>
    add: (source: string, options?: { global?: boolean; agents?: string[]; skills?: string[] }) => Promise<CommandResult>
    list: () => Promise<{ skills: SkillInfo[]; lock: any }>
    remove: (skillName: string, options?: { global?: boolean }) => Promise<CommandResult>
    check: () => Promise<CommandResult>
    update: () => Promise<CommandResult>
    init: (name: string, targetDir?: string) => Promise<CommandResult & { path: string }>
    stats: () => Promise<{ success: boolean; data?: { totalSkills: number; totalAuthors: number; lastSyncedAt: Date | null }; error?: string }>
  }
  shell: {
    openExternal: (url: string) => Promise<void>
    openPath: (filePath: string) => Promise<void>
  }
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}
