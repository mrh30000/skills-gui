import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import SearchPage from './SearchPage'

const mockSkills = [
  {
    id: '1',
    name: 'test-skill',
    description: 'A test skill',
    author: 'testuser',
    authorAvatar: 'https://example.com/avatar.png',
    stars: 1000,
    forks: 500,
    githubUrl: 'https://github.com/testuser/test-skill',
    updatedAt: Date.now(),
  },
]

describe('SearchPage', () => {
  const mockNavigate = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.search = vi.fn()
  })

  it('renders search page correctly', () => {
    render(<SearchPage onNavigate={mockNavigate} />)
    expect(screen.getByRole('heading', { name: '搜索技能' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/搜索技能\.\.\./)).toBeInTheDocument()
  })

  it('displays popular queries when not searched', () => {
    render(<SearchPage onNavigate={mockNavigate} />)
    expect(screen.getByText('热门:')).toBeInTheDocument()
    expect(screen.getByText('react')).toBeInTheDocument()
    expect(screen.getByText('typescript')).toBeInTheDocument()
    expect(screen.getByText('testing')).toBeInTheDocument()
  })

  it('performs search when pressing Enter', async () => {
    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)
    const searchButton = screen.getByRole('button', { name: '搜索' })

    await userEvent.type(input, 'test query')
    fireEvent.click(searchButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.search).toHaveBeenCalledWith('test query')
    })
  })

  it('performs search when clicking popular tag', async () => {
    render(<SearchPage onNavigate={mockNavigate} />)
    const reactTag = screen.getByRole('button', { name: 'react' })

    fireEvent.click(reactTag)

    await waitFor(() => {
      expect(window.electronAPI!.skills.search).toHaveBeenCalledWith('react')
    })
  })

  it('displays loading state during search', async () => {
    let resolvePromise: any
    window.electronAPI!.skills.search = vi.fn(() => new Promise((resolve) => {
      resolvePromise = resolve
    }))

    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test')
    const searchButtons = screen.getAllByText('搜索')
    const searchButton = searchButtons.find(btn => btn.tagName === 'BUTTON' && !btn.closest('aside'))
    if (searchButton) fireEvent.click(searchButton)

    // Check that the main button is disabled
    const buttons = screen.getAllByRole('button')
    const mainButtons = buttons.filter(btn => !btn.closest('aside'))
    expect(mainButtons[0]).toBeDisabled()
  })

  it('displays search results', async () => {
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test')
    fireEvent.click(screen.getByRole('button', { name: '搜索' }))

    await waitFor(() => {
      expect(screen.getByText('test-skill')).toBeInTheDocument()
    })
  })

  it('displays no results message when search returns empty', async () => {
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({
      skills: [],
    })

    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'nonexistent')
    fireEvent.click(screen.getByRole('button', { name: '搜索' }))

    await waitFor(() => {
      expect(screen.getByText('未找到匹配的技能')).toBeInTheDocument()
    })
  })

  it('handles install skill', async () => {
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })
    window.electronAPI!.skills.add = vi.fn().mockResolvedValue({
      code: 0,
    })

    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test')
    fireEvent.click(screen.getByRole('button', { name: '搜索' }))

    await waitFor(() => {
      expect(screen.getByText('test-skill')).toBeInTheDocument()
    })

    fireEvent.click(screen.getAllByRole('button', { name: '安装' })[0])

    await waitFor(() => {
      expect(window.electronAPI!.skills.add).toHaveBeenCalledWith(
        'testuser/test-skill@test-skill',
        { global: true }
      )
    })
  })

  it('opens GitHub URL when external link is clicked', async () => {
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<SearchPage onNavigate={mockNavigate} />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test')
    fireEvent.click(screen.getByRole('button', { name: '搜索' }))

    await waitFor(() => {
      expect(screen.getByText('test-skill')).toBeInTheDocument()
    })

    const externalLinks = screen.getAllByRole('button', { name: '' })
    const externalLink = externalLinks.find((button) =>
      button.querySelector('svg')
    )

    fireEvent.click(externalLinks![0])

    expect(window.electronAPI!.shell.openExternal).toHaveBeenCalledWith(
      'https://github.com/testuser/test-skill'
    )
  })
})
