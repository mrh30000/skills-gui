import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import UpdatesPage from './UpdatesPage'

describe('UpdatesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.check = vi.fn()
    window.electronAPI!.skills.update = vi.fn()
  })

  it('renders updates page correctly', () => {
    render(<UpdatesPage />)
    expect(screen.getByRole('heading', { name: '检查更新' })).toBeInTheDocument()
    expect(screen.getByText('检测并更新已安装的技能到最新版本')).toBeInTheDocument()
  })

  it('checks for updates when check button is clicked', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.check).toHaveBeenCalled()
    })
  })

  it('displays number of available updates', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('2 个技能有可用更新')).toBeInTheDocument()
    })
  })

  it('displays all skills are up to date', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\nAll skills are up to date',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('所有技能已是最新版本')).toBeInTheDocument()
    })
  })

  it('enables update button when updates are available', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      const updateButton = screen.getByRole('button', { name: /更新全部/i })
      expect(updateButton).not.toBeDisabled()
    })
  })

  it('updates all skills when update button is clicked', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })
    window.electronAPI!.skills.update = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Updated 2 skills',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('2 个技能有可用更新')).toBeInTheDocument()
    })

    const updateButton = screen.getByRole('button', { name: /更新全部/i })
    fireEvent.click(updateButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.update).toHaveBeenCalled()
    })
  })

  it('disables update button when no updates available', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\nAll skills are up to date',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      const updateButton = screen.getByRole('button', { name: /更新全部/i })
      expect(updateButton).toBeDisabled()
    })
  })

  it('disables buttons during checking', async () => {
    let resolvePromise: any
    window.electronAPI!.skills.check = vi.fn(() => new Promise((resolve) => {
      resolvePromise = resolve
    }))

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(checkButton).toBeDisabled()
    })
  })

  it('disables buttons during updating', async () => {
    let resolvePromise: any
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })
    window.electronAPI!.skills.update = vi.fn(() => new Promise((resolve) => {
      resolvePromise = resolve
    }))

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('2 个技能有可用更新')).toBeInTheDocument()
    })

    const updateButton = screen.getByRole('button', { name: /更新全部/i })
    fireEvent.click(updateButton)

    await waitFor(() => {
      expect(updateButton).toBeDisabled()
    })
  })

  it('displays help text initially', () => {
    render(<UpdatesPage />)
    expect(screen.getByText('点击检查更新查看可用更新')).toBeInTheDocument()
  })

  it('displays check output', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('检查结果')).toBeInTheDocument()
    })
  })

  it('displays update output', async () => {
    window.electronAPI!.skills.check = vi.fn().mockResolvedValue({
      stdout: 'Checking for updates...\n2 update(s) available',
    })
    window.electronAPI!.skills.update = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Updated 2 skills',
    })

    render(<UpdatesPage />)

    const buttons = screen.getAllByRole('button')
    const checkButton = buttons.find(btn => btn.textContent?.includes('检查更新') && !btn.closest('aside'))
    if (checkButton) fireEvent.click(checkButton)

    await waitFor(() => {
      expect(screen.getByText('2 个技能有可用更新')).toBeInTheDocument()
    })

    const updateButton = screen.getByRole('button', { name: /更新全部/i })
    fireEvent.click(updateButton)

    await waitFor(() => {
      expect(screen.getByText('更新日志')).toBeInTheDocument()
    })
  })
})
