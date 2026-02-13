import { screen } from '@testing-library/react'
import { render } from './test/test-utils'
import { describe, it, expect } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders default search page', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: '搜索技能' })).toBeInTheDocument()
  })

  it('renders sidebar component', async () => {
    render(<App />)
    expect(await screen.findByText('skills.sh')).toBeInTheDocument()
  })

  it('contains navigation items', async () => {
    render(<App />)
    const buttons = await screen.findAllByRole('button')
    const navLabels = buttons.map(btn => btn.textContent?.trim())
    expect(navLabels).toContain('搜索技能')
    expect(navLabels).toContain('安装技能')
    expect(navLabels).toContain('已安装')
    expect(navLabels).toContain('检查更新')
    expect(navLabels).toContain('创建技能')
  })
})
