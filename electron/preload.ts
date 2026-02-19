import { contextBridge, ipcRenderer } from 'electron';
import type { Skill } from './shared/types';

export interface SkillInfo {
  name: string;
  path: string;
  agent: string;
  scope: 'global' | 'local';
}

export interface SkillSearchResult extends Skill {}

export interface CommandResult {
  stdout: string;
  stderr: string;
  code: number;
}

const electronAPI = {
  // Skills operations
  skills: {
    find: (query: string): Promise<CommandResult> =>
      ipcRenderer.invoke('skills:find', query),

    search: (query: string, page?: number, limit?: number): Promise<{ skills: SkillSearchResult[]; pagination?: any; error?: string }> =>
      ipcRenderer.invoke('skills:search', query, page, limit),

    // 数据库相关操作
    sync: (options?: { search?: string; sortBy?: 'stars' | 'forks' | 'updated_at'; maxPages?: number }): Promise<{ success: boolean; data?: any; error?: string }> =>
      ipcRenderer.invoke('skills:sync', options),

    searchDb: (params: { search?: string; sortBy?: 'stars' | 'forks' | 'updated_at'; page?: number; limit?: number }): Promise<{ success: boolean; data?: any; error?: string }> =>
      ipcRenderer.invoke('skills:searchDb', params),

    stats: (): Promise<{ success: boolean; data?: { totalSkills: number; totalAuthors: number; lastSyncedAt: Date | null }; error?: string }> =>
      ipcRenderer.invoke('skills:stats'),

    add: (source: string, options?: { global?: boolean; agents?: string[]; skills?: string[] }): Promise<CommandResult> =>
      ipcRenderer.invoke('skills:add', source, options || {}),

    list: (): Promise<{ skills: SkillInfo[]; lock: any }> =>
      ipcRenderer.invoke('skills:list'),

    remove: (skillName: string, options?: { global?: boolean }): Promise<CommandResult> =>
      ipcRenderer.invoke('skills:remove', skillName, options || {}),

    check: (): Promise<CommandResult> =>
      ipcRenderer.invoke('skills:check'),

    update: (): Promise<CommandResult> =>
      ipcRenderer.invoke('skills:update'),

    init: (name: string, targetDir?: string): Promise<CommandResult & { path: string }> =>
      ipcRenderer.invoke('skills:init', name, targetDir),
  },
  
  // Shell operations
  shell: {
    openExternal: (url: string): Promise<void> =>
      ipcRenderer.invoke('shell:openExternal', url),

    openPath: (filePath: string): Promise<void> =>
      ipcRenderer.invoke('shell:openPath', filePath),

    openTerminal: (command: string, cwd?: string): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('shell:openTerminal', command, cwd),

    selectFolder: (): Promise<{ canceled: boolean; path?: string }> =>
      ipcRenderer.invoke('shell:selectFolder'),
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

declare global {
  interface Window {
    electronAPI: typeof electronAPI;
  }
}
