/**
 * 空格键平移 Hook
 * 
 * 实现空格+拖拽平移画布功能
 * 需求: 2.2
 */

import { useState, useEffect, useCallback } from 'react';

/**
 * 空格键平移 Hook
 * 
 * 当用户按住空格键时，启用拖拽平移模式
 * 
 * @returns {Object} 包含 isSpacePressed 状态
 */
export function useSpacePan() {
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // 忽略输入框中的空格键
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      (event.target as HTMLElement)?.isContentEditable
    ) {
      return;
    }

    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault();
      setIsSpacePressed(true);
    }
  }, []);

  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    if (event.code === 'Space') {
      setIsSpacePressed(false);
    }
  }, []);

  // 当窗口失去焦点时重置状态
  const handleBlur = useCallback(() => {
    setIsSpacePressed(false);
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [handleKeyDown, handleKeyUp, handleBlur]);

  return { isSpacePressed };
}
