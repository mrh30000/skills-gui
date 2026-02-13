import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    skills: {
      search: vi.fn().mockResolvedValue({ skills: [], pagination: null }),
      searchDb: vi.fn().mockResolvedValue({ success: true, data: { skills: [] } }),
      sync: vi.fn().mockResolvedValue({ success: true, data: {} }),
      stats: vi.fn().mockResolvedValue({ success: true, data: {} }),
      add: vi.fn().mockResolvedValue({ stdout: '', stderr: '', code: 0 }),
      remove: vi.fn().mockResolvedValue({ stdout: '', stderr: '', code: 0 }),
      list: vi.fn().mockResolvedValue({ skills: [], lock: {} }),
      check: vi.fn().mockResolvedValue({ stdout: '', stderr: '', code: 0 }),
      update: vi.fn().mockResolvedValue({ stdout: '', stderr: '', code: 0 }),
      init: vi.fn().mockResolvedValue({ stdout: '', stderr: '', code: 0, path: '/tmp/test' }),
    },
    shell: {
      openExternal: vi.fn(),
      openPath: vi.fn(),
    },
  },
  writable: true,
})

// Mock window.confirm
Object.defineProperty(window, 'confirm', {
  value: vi.fn(),
  writable: true,
})
