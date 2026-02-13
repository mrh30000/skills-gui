import { screen, fireEvent, waitFor } from '@testing-library/react'
import { render } from '../test/test-utils'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import CreatePage from './CreatePage'

describe('CreatePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.init = vi.fn()
  })

  it('renders create page correctly', () => {
    render(<CreatePage />)
    expect(screen.getByRole('heading', { name: '创建技能' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/my-awesome-skill/i)).toBeInTheDocument()
  })

  it('normalizes skill name to lowercase and kebab-case', async () => {
    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    await userEvent.type(input, 'My Test Skill')

    expect(input).toHaveValue('my-test-skill')
  })

  it('removes invalid characters from skill name', async () => {
    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    await userEvent.type(input, 'my@#$skill')

    // Component replaces non-alphanumeric characters with hyphens
    expect(input).toHaveValue('my---skill')
  })

  it('does not create skill when name is empty', () => {
    render(<CreatePage />)

    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    expect(createButton).toBeDisabled()
  })

  it('creates skill with valid name', async () => {
    window.electronAPI!.skills.init = vi.fn().mockResolvedValue({
      code: 0,
      path: '/path/to/my-skill',
    })

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    await waitFor(() => {
      expect(window.electronAPI!.skills.init).toHaveBeenCalledWith('my-skill')
    })
  })

  it('displays success message on successful creation', async () => {
    window.electronAPI!.skills.init = vi.fn().mockResolvedValue({
      code: 0,
      path: '/path/to/my-skill',
    })

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    await waitFor(() => {
      expect(screen.getByText((content) => content.includes('创建成功！'))).toBeInTheDocument()
    })
  })

  it('displays error message on failed creation', async () => {
    window.electronAPI!.skills.init = vi.fn().mockResolvedValue({
      code: 1,
      stderr: 'Creation failed',
    })

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    await waitFor(() => {
      // Check for error message text
      expect(screen.getByText('Creation failed')).toBeInTheDocument()
    })
  })

  it('clears input after successful creation', async () => {
    window.electronAPI!.skills.init = vi.fn().mockResolvedValue({
      code: 0,
      path: '/path/to/my-skill',
    })

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i) as HTMLInputElement
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    await waitFor(() => {
      const updatedInput = screen.getByPlaceholderText(/my-awesome-skill/i) as HTMLInputElement
      expect(updatedInput.value).toBe('')
    })
  })

  it('opens folder when folder button is clicked', async () => {
    window.electronAPI!.skills.init = vi.fn().mockResolvedValue({
      code: 0,
      path: '/path/to/my-skill',
    })

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    await waitFor(() => {
      const folderButton = screen.getByRole('button', { name: /打开文件夹/i })
      fireEvent.click(folderButton)
    })

    expect(window.electronAPI!.shell.openPath).toHaveBeenCalledWith('/path/to/my-skill')
  })

  it('displays loading state during creation', async () => {
    let resolvePromise: any
    window.electronAPI!.skills.init = vi.fn(() => new Promise((resolve) => {
      resolvePromise = resolve
    }))

    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    const createButtons = screen.getAllByRole('button')
    const createButton = createButtons.find(btn => btn.textContent?.includes('创建技能'))
    
    if (createButton) {
      await userEvent.type(input, 'my-skill')
      fireEvent.click(createButton)
    }

    expect(screen.getByText('创建中...')).toBeInTheDocument()
  })

  it('displays template preview with default name', () => {
    render(<CreatePage />)
    expect(screen.getByText('技能模板预览')).toBeInTheDocument()
    expect(screen.getByText((content) => content.includes('my-skill'))).toBeInTheDocument()
  })

  it('updates template preview with user input', async () => {
    render(<CreatePage />)

    const input = screen.getByPlaceholderText(/my-awesome-skill/i)
    await userEvent.clear(input)
    await userEvent.type(input, 'test-skill')

    // The template preview should show the user input
    expect(screen.getByText((content) => content.includes('test-skill'))).toBeInTheDocument()
  })

  it('displays help text for next steps', () => {
    render(<CreatePage />)
    expect(screen.getByText('下一步')).toBeInTheDocument()
    expect(screen.getByText('编辑 SKILL.md 文件定义技能指令')).toBeInTheDocument()
  })
})
