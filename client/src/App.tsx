import { ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ThemeToggle } from './components/ui/ThemeToggle'
import { SearchBox } from './components/ui/SearchBox'
import { useTheme } from './hooks/useTheme'
import { useUndoRedo, useCanUndo, useCanRedo } from './hooks/useUndoRedo'
import { useSearch } from './hooks/useSearch'
import { CanvasContainer } from './components/canvas/CanvasContainer'

// 撤销/重做按钮组件 - 需求 11.1, 11.2
function UndoRedoButtons() {
  const { undo, redo } = useUndoRedo();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  
  return (
    <>
      {/* 撤销按钮 */}
      <button
        onClick={undo}
        disabled={!canUndo}
        className="p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-hover"
        title="撤销 (Ctrl+Z)"
      >
        <svg className="w-5 h-5 text-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
        </svg>
      </button>
      
      {/* 重做按钮 */}
      <button
        onClick={redo}
        disabled={!canRedo}
        className="p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-hover"
        title="重做 (Ctrl+Shift+Z)"
      >
        <svg className="w-5 h-5 text-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
        </svg>
      </button>
    </>
  );
}

function App() {
  // 初始化主题系统
  useTheme();
  
  // 搜索功能 - 需求 12.1, 12.5
  const { isSearchOpen, openSearch, closeSearch } = useSearch();

  return (
    <ReactFlowProvider>
      <div className="w-screen h-screen bg-canvas-bg">
        {/* 顶部工具栏 */}
        <header className="fixed top-4 right-4 z-50">
          <div className="toolbar-capsule flex items-center gap-1">
            {/* 搜索按钮 - 需求 12.1 */}
            <button
              onClick={openSearch}
              className="toolbar-button"
              title="搜索 (Ctrl+F / Cmd+F)"
            >
              <svg className="w-5 h-5 text-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
            <div className="w-px h-6 bg-border mx-1" />
            <UndoRedoButtons />
            <div className="w-px h-6 bg-border mx-1" />
            <ThemeToggle />
          </div>
        </header>

        {/* 全局搜索框 - 需求 12.1, 12.2, 12.3, 12.4, 12.5 */}
        <SearchBox isOpen={isSearchOpen} onClose={closeSearch} />

        {/* 画布区域 */}
        <main className="w-full h-full">
          <CanvasContainer />
        </main>
      </div>
    </ReactFlowProvider>
  )
}

export default App
