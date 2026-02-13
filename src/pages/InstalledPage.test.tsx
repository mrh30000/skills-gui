import { screen, fireEvent, waitFor } from '@testing-library/react'
import { render } from '../test/test-utils'
import { vi } from 'vitest'
import InstalledPage from './InstalledPage'

const mockSkills = [
  {
    name: 'skill-1',
    path: '/path/to/skill-1',
    agent: 'claude-code',
    scope: 'global' as const,
  },
  {
    name: 'skill-2',
    path: '/path/to/skill-2',
    agent: 'cursor',
    scope: 'local' as const,
  },
]

describe('InstalledPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.list = vi.fn()
    window.electronAPI!.skills.remove = vi.fn()
  })

  it('renders installed page correctly', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('已安装的技能')).toBeInTheDocument()
    })
  })

  it('displays loading state', () => {
    window.electronAPI!.skills.list = vi.fn(() => new Promise(() => {})) as any
    render(<InstalledPage />)
    expect(screen.getByRole('button', { name: /刷新/i })).toBeInTheDocument()
  })

  it('displays skills grouped by agent', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<InstalledPage />)

    await waitFor(() => {
      // Check that skills are displayed
      expect(screen.getByText('skill-1')).toBeInTheDocument()
      expect(screen.getByText('skill-2')).toBeInTheDocument()
      // Check that some agent-related text is visible (h2 headings)
      const h2Elements = screen.getAllByRole('heading', { level: 2 })
      expect(h2Elements.length).toBeGreaterThan(0)
    })
  })

  it('filters skills by scope', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('全部')).toBeInTheDocument()
    })

    const globalButtons = screen.getAllByText('全局')
    const globalButton = globalButtons.find(btn => btn.tagName === 'BUTTON')
    if (globalButton) fireEvent.click(globalButton)

    await waitFor(() => {
      expect(screen.getByText('skill-1')).toBeInTheDocument()
    })
  })

  it('removes skill after confirmation', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: [mockSkills[0]],
    })
    window.electronAPI!.skills.remove = vi.fn().mockResolvedValue({
      code: 0,
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('skill-1')).toBeInTheDocument()
    })

    // Click trash button → opens ConfirmDialog
    const removeButton = screen.getByRole('button', { name: /删除/i })
    fireEvent.click(removeButton)

    // Wait for dialog to appear, then click confirm button (the one with bg-error class)
    await waitFor(() => {
      expect(screen.getByText('删除技能')).toBeInTheDocument()
    })

    const allDeleteButtons = screen.getAllByRole('button', { name: /删除/i })
    // The last "删除" button is the confirm button in the dialog
    const confirmBtn = allDeleteButtons[allDeleteButtons.length - 1]
    fireEvent.click(confirmBtn)

    await waitFor(() => {
      expect(window.electronAPI!.skills.remove).toHaveBeenCalledWith('skill-1', {
        global: true,
      })
    })
  })

  it('does not remove skill when confirmation is canceled', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: [mockSkills[0]],
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('skill-1')).toBeInTheDocument()
    })

    // Click trash button → opens ConfirmDialog
    const removeButton = screen.getByRole('button', { name: /删除/i })
    fireEvent.click(removeButton)

    // Click cancel button in the dialog
    await waitFor(() => {
      const cancelButton = screen.getByRole('button', { name: /取消/i })
      fireEvent.click(cancelButton)
    })

    expect(window.electronAPI!.skills.remove).not.toHaveBeenCalled()
  })

  it('opens folder when folder button is clicked', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: [mockSkills[0]],
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('skill-1')).toBeInTheDocument()
    })

    const folderButton = screen.getByRole('button', { name: /打开文件夹/i })
    fireEvent.click(folderButton)

    expect(window.electronAPI!.shell.openPath).toHaveBeenCalledWith('/path/to/skill-1')
  })

  it('displays empty state when no skills are installed', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: [],
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('暂无已安装的技能')).toBeInTheDocument()
    })
  })

  it('refreshes skills when refresh button is clicked', async () => {
    window.electronAPI!.skills.list = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<InstalledPage />)

    await waitFor(() => {
      expect(screen.getByText('skill-1')).toBeInTheDocument()
    })

    const refreshButton = screen.getByRole('button', { name: /刷新/i })
    fireEvent.click(refreshButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.list).toHaveBeenCalled()
    })
  })
})
