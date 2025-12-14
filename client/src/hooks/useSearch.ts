/**
 * 全局搜索 Hook
 * 
 * 管理搜索框的打开/关闭状态
 * 监听 Cmd+F / Ctrl+F 快捷键
 * 
 * 需求: 12.1, 12.5
 */

import { useState, useEffect, useCallback } from 'react';

export function useSearch() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // 打开搜索框
  const openSearch = useCallback(() => {
    setIsSearchOpen(true);
  }, []);

  // 关闭搜索框
  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
  }, []);

  // 切换搜索框
  const toggleSearch = useCallback(() => {
    setIsSearchOpen((prev) => !prev);
  }, []);

  // 监听键盘快捷键 - 需求 12.1
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+F (Mac) 或 Ctrl+F (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
        e.preventDefault();
        openSearch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSearch]);

  return {
    isSearchOpen,
    openSearch,
    closeSearch,
    toggleSearch,
  };
}
