import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    skills: {
      search: vi.fn(),
      add: vi.fn(),
      remove: vi.fn(),
      list: vi.fn(),
      check: vi.fn(),
      update: vi.fn(),
      init: vi.fn(),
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
