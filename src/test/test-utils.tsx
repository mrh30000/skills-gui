import { type ReactElement } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { ToastProvider } from '../components/Toast'

/**
 * 自定义 render 函数，自动包裹 ToastProvider 等全局 Provider
 */
function AllProviders({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>
}

function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) {
  return render(ui, { wrapper: AllProviders, ...options })
}

// 重新导出 testing-library 的所有内容
export * from '@testing-library/react'

// 用自定义 render 覆盖默认 render
export { renderWithProviders as render }
