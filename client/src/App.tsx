import { ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ThemeToggle } from './components/ui/ThemeToggle'
import { useTheme } from './hooks/useTheme'
import { CanvasContainer } from './components/canvas/CanvasContainer'

function App() {
  // 初始化主题系统
  useTheme();

  return (
    <ReactFlowProvider>
      <div className="w-screen h-screen bg-canvas-bg">
        {/* 顶部工具栏 */}
        <header className="fixed top-4 right-4 z-50">
          <div className="toolbar-capsule flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>

        {/* 画布区域 */}
        <main className="w-full h-full">
          <CanvasContainer />
        </main>
      </div>
    </ReactFlowProvider>
  )
}

export default App
