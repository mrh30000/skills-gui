import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import InstallPage from './InstallPage'

describe('InstallPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.add = vi.fn()
  })

  it('renders install page correctly', () => {
    render(<InstallPage onNavigate={vi.fn()} />)
    expect(screen.getByRole('heading', { name: '安装技能' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/owner\/repo/i)).toBeInTheDocument()
  })

  it('toggles global/local scope', async () => {
    render(<InstallPage onNavigate={vi.fn()} />)

    const globalButton = screen.getByText('全局安装').closest('button')
    const localButton = screen.getByText('项目安装').closest('button')

    expect(globalButton).toHaveClass('border-primary')
    expect(localButton).not.toHaveClass('border-primary')

    fireEvent.click(localButton!)

    await waitFor(() => {
      expect(localButton).toHaveClass('border-primary')
      expect(globalButton).not.toHaveClass('border-primary')
    })
  })

  it('toggles agent selection', async () => {
    render(<InstallPage onNavigate={vi.fn()} />)

    const claudeCodeButton = screen.getByText('Claude Code')
    fireEvent.click(claudeCodeButton)

    await waitFor(() => {
      expect(claudeCodeButton.closest('button')).toHaveClass('border-primary')
    })

    fireEvent.click(claudeCodeButton)

    await waitFor(() => {
      expect(claudeCodeButton.closest('button')).not.toHaveClass('border-primary')
    })
  })

  it('selects all agents when select all button is clicked', async () => {
    render(<InstallPage onNavigate={vi.fn()} />)

    const selectAllButton = screen.getByText('全选')
    fireEvent.click(selectAllButton)

    await waitFor(() => {
      expect(screen.getByText('取消全选')).toBeInTheDocument()
    })

    fireEvent.click(selectAllButton)

    await waitFor(() => {
      expect(screen.getByText('全选')).toBeInTheDocument()
    })
  })

  it('does not install when source is empty', () => {
    render(<InstallPage onNavigate={vi.fn()} />)

    const installButton = screen.getByRole('button', { name: /安装技能/i })
    expect(installButton).toBeDisabled()
  })

  it('installs skill with correct parameters', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Installation successful',
    })

    render(<InstallPage onNavigate={vi.fn()} />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.add).toHaveBeenCalledWith('owner/repo', {
        global: true,
        agents: undefined,
      })
    })
  })

  it('installs skill with selected agents', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
    })

    render(<InstallPage onNavigate={vi.fn()} />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(screen.getByText('Claude Code'))
    fireEvent.click(installButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.add).toHaveBeenCalledWith('owner/repo', {
        global: true,
        agents: ['claude-code'],
      })
    })
  })

  it('displays success message on successful installation', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Installation successful',
    })

    render(<InstallPage onNavigate={vi.fn()} />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    await waitFor(() => {
      expect(screen.getByText('安装成功')).toBeInTheDocument()
    })
  })

  it('displays error message on failed installation', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 1,
      stderr: 'Installation failed',
    })

    render(<InstallPage onNavigate={vi.fn()} />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    await waitFor(() => {
      expect(screen.getByText('安装失败')).toBeInTheDocument()
    })
  })

  it('displays loading state during installation', async () => {
    let resolvePromise: any
    window.electronAPI!.skills.add = vi.fn(() => new Promise((resolve) => {
      resolvePromise = resolve
    }))

    render(<InstallPage onNavigate={vi.fn()} />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    expect(screen.getByText('安装中...')).toBeInTheDocument()
  })
})
