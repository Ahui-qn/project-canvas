/**
 * 撤销/重做 Hook
 * 
 * 处理 Ctrl+Z 撤销和 Ctrl+Shift+Z 重做的键盘快捷键
 * 
 * 需求: 11.1, 11.2
 */

import { useEffect, useCallback } from 'react';
import { useStore } from 'zustand';
import { useCanvasStore } from '../store/canvasStore';

// 获取 temporal store 的 hook
export function useUndoRedo() {
  const temporalStore = useCanvasStore.temporal;
  
  // 撤销操作 - 需求 11.1
  const undo = useCallback(() => {
    const { undo: doUndo, pastStates } = temporalStore.getState();
    if (pastStates.length > 0) {
      doUndo();
    }
  }, [temporalStore]);
  
  // 重做操作 - 需求 11.2
  const redo = useCallback(() => {
    const { redo: doRedo, futureStates } = temporalStore.getState();
    if (futureStates.length > 0) {
      doRedo();
    }
  }, [temporalStore]);
  
  // 监听键盘快捷键
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // 检查焦点是否在输入框中
      const activeElement = document.activeElement;
      const isInputFocused = 
        activeElement?.tagName === 'INPUT' ||
        activeElement?.tagName === 'TEXTAREA' ||
        (activeElement as HTMLElement)?.isContentEditable;
      
      // 在输入框中时不处理快捷键
      if (isInputFocused) {
        return;
      }
      
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifierKey = isMac ? event.metaKey : event.ctrlKey;
      
      // Ctrl+Z / Cmd+Z 撤销 - 需求 11.1
      if (modifierKey && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }
      
      // Ctrl+Shift+Z / Cmd+Shift+Z 重做 - 需求 11.2
      if (modifierKey && event.key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
        return;
      }
      
      // Ctrl+Y / Cmd+Y 重做（Windows 风格）
      if (modifierKey && event.key === 'y') {
        event.preventDefault();
        redo();
        return;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);
  
  // 返回撤销/重做方法和状态
  return {
    undo,
    redo,
  };
}

// 导出便捷的状态 hooks - 使用 useStore 来订阅 temporal store
export function useCanUndo(): boolean {
  const pastStates = useStore(useCanvasStore.temporal, (state) => state.pastStates);
  return pastStates.length > 0;
}

export function useCanRedo(): boolean {
  const futureStates = useStore(useCanvasStore.temporal, (state) => state.futureStates);
  return futureStates.length > 0;
}
