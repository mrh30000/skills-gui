import { useState } from 'react'
import Sidebar from './components/Sidebar'
import SearchPage from './pages/SearchPage'
import InstalledPage from './pages/InstalledPage'
import UpdatesPage from './pages/UpdatesPage'
import CreatePage from './pages/CreatePage'
import InstallPage from './pages/InstallPage'

export type Page = 'search' | 'install' | 'installed' | 'updates' | 'create'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('search')

  const renderPage = () => {
    switch (currentPage) {
      case 'search':
        return <SearchPage onNavigate={setCurrentPage} />
      case 'install':
        return <InstallPage onNavigate={setCurrentPage} />
      case 'installed':
        return <InstalledPage />
      case 'updates':
        return <UpdatesPage />
      case 'create':
        return <CreatePage />
      default:
        return <SearchPage onNavigate={setCurrentPage} />
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {/* macOS title bar area */}
      <div className="absolute top-0 left-0 right-0 h-8 titlebar-drag" />
      
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      
      <main className="flex-1 overflow-hidden">
        {renderPage()}
      </main>
    </div>
  )
}

export default App
