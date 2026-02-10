import { Search, Download, Package, RefreshCw, Plus, ExternalLink } from 'lucide-react'
import type { Page } from '../App'

interface SidebarProps {
  currentPage: Page
  onNavigate: (page: Page) => void
}

const LOGO_LINES = [
  '███████╗██╗  ██╗██╗██╗     ██╗     ███████╗',
  '██╔════╝██║ ██╔╝██║██║     ██║     ██╔════╝',
  '███████╗█████╔╝ ██║██║     ██║     ███████╗',
  '╚════██║██╔═██╗ ██║██║     ██║     ╚════██║',
  '███████║██║  ██╗██║███████╗███████╗███████║',
  '╚══════╝╚═╝  ╚═╝╚═╝╚══════╝╚══════╝╚══════╝',
]

const GRAYS = ['#bcbcbc', '#a8a8a8', '#8c8c8c', '#707070', '#545454', '#3d3d3d']

export default function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  const navItems = [
    { id: 'search' as Page, label: '搜索技能', icon: Search },
    { id: 'install' as Page, label: '安装技能', icon: Download },
    { id: 'installed' as Page, label: '已安装', icon: Package },
    { id: 'updates' as Page, label: '检查更新', icon: RefreshCw },
    { id: 'create' as Page, label: '创建技能', icon: Plus },
  ]

  const openSkillsSh = () => {
    window.electronAPI?.shell.openExternal('https://skills.sh/')
  }

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      {/* Logo */}
      <div className="p-4 pt-10 titlebar-drag">
        <div className="font-mono text-[6px] leading-[6px] select-none logo-glow titlebar-no-drag">
          {LOGO_LINES.map((line, i) => (
            <div key={i} style={{ color: GRAYS[i] }}>{line}</div>
          ))}
        </div>
        <p className="text-muted text-xs mt-3 font-mono">The open agent skills ecosystem</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.id
            return (
              <li key={item.id}>
                <button
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'text-muted hover:text-foreground hover:bg-card-hover'
                  }`}
                >
                  <Icon size={18} />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <button
          onClick={openSkillsSh}
          className="w-full flex items-center justify-center gap-2 text-muted hover:text-foreground text-sm transition-colors"
        >
          <span>skills.sh</span>
          <ExternalLink size={14} />
        </button>
        <p className="text-center text-muted/50 text-xs mt-2 font-mono">v1.0.0</p>
      </div>
    </aside>
  )
}
