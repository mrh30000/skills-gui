import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders default search page', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: '搜索技能' })).toBeInTheDocument()
  })

  it('renders sidebar component', () => {
    render(<App />)
    expect(screen.getByText('skills.sh')).toBeInTheDocument()
  })

  it('contains navigation items', () => {
    render(<App />)
    const buttons = screen.getAllByRole('button')
    const navLabels = buttons.map(btn => btn.textContent?.trim())
    expect(navLabels).toContain('搜索技能')
    expect(navLabels).toContain('安装技能')
    expect(navLabels).toContain('已安装')
    expect(navLabels).toContain('检查更新')
    expect(navLabels).toContain('创建技能')
  })
})
