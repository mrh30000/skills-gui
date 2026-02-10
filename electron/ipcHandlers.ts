import { ipcMain } from 'electron'
import { getSyncService } from './services/syncService'

/**
 * 注册所有IPC处理器
 */
export function registerIpcHandlers() {
  const syncService = getSyncService()

  // 同步技能数据到数据库
  ipcMain.handle('skills:sync', async (_event, options) => {
    try {
      const result = await syncService.sync(options)
      return { success: true, data: result }
    } catch (error) {
      console.error('IPC同步失败:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      }
    }
  })

  // 从数据库搜索技能
  ipcMain.handle('skills:searchDb', async (_event, params) => {
    try {
      const result = await syncService.searchFromDatabase(params)
      return { success: true, data: result }
    } catch (error) {
      console.error('IPC搜索失败:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      }
    }
  })

  // 获取统计信息
  ipcMain.handle('skills:stats', async () => {
    try {
      const stats = await syncService.getStats()
      return { success: true, data: stats }
    } catch (error) {
      console.error('IPC获取统计失败:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      }
    }
  })

  console.log('IPC处理器注册完成')
}
