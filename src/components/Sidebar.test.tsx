import { screen, fireEvent } from '@testing-library/react'
import { render } from '../test/test-utils'
import { vi } from 'vitest'
import Sidebar from './Sidebar'

describe('Sidebar', () => {
  const mockNavigate = vi.fn()

  beforeEach(() => {
    mockNavigate.mockClear()
  })

  it('renders logo correctly', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    expect(screen.getByText('The open agent skills ecosystem')).toBeInTheDocument()
  })

  it('renders all navigation items', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    expect(screen.getByText('搜索技能')).toBeInTheDocument()
    expect(screen.getByText('安装技能')).toBeInTheDocument()
    expect(screen.getByText('已安装')).toBeInTheDocument()
    expect(screen.getByText('检查更新')).toBeInTheDocument()
    expect(screen.getByText('创建技能')).toBeInTheDocument()
  })

  it('highlights active page', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    const searchButton = screen.getByText('搜索技能').closest('button')
    expect(searchButton).toHaveClass('bg-primary/10')
  })

  it('calls onNavigate when nav item is clicked', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByText('安装技能'))
    expect(mockNavigate).toHaveBeenCalledWith('install')
  })

  it('calls window.electronAPI.shell.openExternal when footer link is clicked', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    const skillsShButton = screen.getByText('skills.sh').closest('button')
    fireEvent.click(skillsShButton!)
    expect(window.electronAPI?.shell.openExternal).toHaveBeenCalledWith('https://skills.sh/')
  })

  it('displays version number', () => {
    render(<Sidebar currentPage="search" onNavigate={mockNavigate} />)
    expect(screen.getByText('v1.0.0')).toBeInTheDocument()
  })
})
