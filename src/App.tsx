import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import Sidebar from './components/Sidebar'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastProvider } from './components/Toast'
import { Loader2 } from 'lucide-react'

// 懒加载页面组件
const SearchPage = lazy(() => import('./pages/SearchPage'))
const InstallPage = lazy(() => import('./pages/InstallPage'))
const InstalledPage = lazy(() => import('./pages/InstalledPage'))
const UpdatesPage = lazy(() => import('./pages/UpdatesPage'))
const CreatePage = lazy(() => import('./pages/CreatePage'))

export type Page = 'search' | 'install' | 'installed' | 'updates' | 'create'

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full">
      <Loader2 className="spinner text-primary" size={32} />
    </div>
  )
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('search')
  const [isTransitioning, setIsTransitioning] = useState(false)

  const handleNavigate = useCallback((page: Page) => {
    if (page === currentPage) return
    setIsTransitioning(true)
    setTimeout(() => {
      setCurrentPage(page)
      setIsTransitioning(false)
    }, 150)
  }, [currentPage])

  // 键盘快捷键: Ctrl/Cmd + 1~5 切换页面
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        const pageMap: Record<string, Page> = {
          '1': 'search',
          '2': 'install',
          '3': 'installed',
          '4': 'updates',
          '5': 'create',
        }
        const page = pageMap[e.key]
        if (page) {
          e.preventDefault()
          handleNavigate(page)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleNavigate])

  const renderPage = () => {
    switch (currentPage) {
      case 'search':
        return <SearchPage />
      case 'install':
        return <InstallPage />
      case 'installed':
        return <InstalledPage />
      case 'updates':
        return <UpdatesPage />
      case 'create':
        return <CreatePage />
      default:
        return <SearchPage />
    }
  }

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div className="flex h-screen bg-background">
          {/* macOS title bar area */}
          <div className="absolute top-0 left-0 right-0 h-8 titlebar-drag" />

          <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />

          <main className="flex-1 overflow-hidden">
            <div
              className={`h-full transition-opacity duration-150 ${
                isTransitioning ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                  {renderPage()}
                </Suspense>
              </ErrorBoundary>
            </div>
          </main>
        </div>
      </ToastProvider>
    </ErrorBoundary>
  )
}

export default App
