import { screen, fireEvent, waitFor } from '@testing-library/react'
import { render } from '../test/test-utils'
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
  beforeEach(() => {
    vi.clearAllMocks()
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({ skills: [] })
  })

  it('renders search page correctly', () => {
    render(<SearchPage />)
    expect(screen.getByRole('heading', { name: '搜索技能' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/搜索技能\.\.\./)).toBeInTheDocument()
  })

  it('performs search when clicking search button', async () => {
    render(<SearchPage />)

    // Wait for initial auto-search to complete
    const searchButton = await screen.findByRole('button', { name: '搜索' })
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test query')
    fireEvent.click(searchButton)

    await waitFor(() => {
      expect(window.electronAPI!.skills.search).toHaveBeenCalledWith('test query', 1, 12)
    })
  })

  it('displays search results', async () => {
    window.electronAPI!.skills.search = vi.fn().mockResolvedValue({
      skills: mockSkills,
    })

    render(<SearchPage />)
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

    render(<SearchPage />)
    const input = screen.getByPlaceholderText(/搜索技能\.\.\./)

    await userEvent.type(input, 'test')

    const searchButton = await screen.findByRole('button', { name: '搜索' })
    fireEvent.click(searchButton)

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

    render(<SearchPage />)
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
})
