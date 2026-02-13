import { screen, fireEvent, waitFor } from '@testing-library/react'
import { render } from '../test/test-utils'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import InstallPage from './InstallPage'

describe('InstallPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.add = vi.fn()
  })

  it('renders install page correctly', () => {
    render(<InstallPage />)
    expect(screen.getByRole('heading', { name: '安装技能' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/owner\/repo/i)).toBeInTheDocument()
  })

  it('toggles global/local scope', async () => {
    render(<InstallPage />)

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
    render(<InstallPage />)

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
    render(<InstallPage />)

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
    render(<InstallPage />)

    const installButton = screen.getByRole('button', { name: /安装技能/i })
    expect(installButton).toBeDisabled()
  })

  it('installs skill with correct parameters', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Installation successful',
    })

    render(<InstallPage />)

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

  it('displays success message on successful installation', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
      stdout: 'Installation successful',
    })

    render(<InstallPage />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    await waitFor(() => {
      const matches = screen.getAllByText('安装成功')
      expect(matches.length).toBeGreaterThanOrEqual(1)
    })
  })

  it('displays error message on failed installation', async () => {
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 1,
      stderr: 'Installation failed',
    })

    render(<InstallPage />)

    const input = screen.getByPlaceholderText(/owner\/repo/i)
    const installButton = screen.getByRole('button', { name: /安装技能/i })

    await userEvent.type(input, 'owner/repo')
    fireEvent.click(installButton)

    await waitFor(() => {
      expect(screen.getByText('安装失败')).toBeInTheDocument()
    })
  })
})
