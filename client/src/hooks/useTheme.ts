import { useEffect, useState, useCallback } from 'react';

// 主题类型
export type Theme = 'light' | 'dark' | 'system';

// 本地存储键名
const THEME_STORAGE_KEY = 'project-canvas-theme';

/**
 * 获取系统主题偏好
 */
function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * 从本地存储获取保存的主题
 */
function getStoredTheme(): Theme | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return null;
}

/**
 * 应用主题到 DOM
 */
function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  const effectiveTheme = theme === 'system' ? getSystemTheme() : theme;
  
  if (effectiveTheme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

/**
 * 主题管理 Hook
 * 
 * 功能：
 * - 检测系统主题偏好并自动应用（需求 1.1）
 * - 支持手动切换深浅色主题（需求 1.2）
 * - 持久化主题选择到本地存储（需求 1.2）
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    // 优先使用本地存储的主题，否则使用系统主题
    return getStoredTheme() || 'system';
  });

  // 计算实际应用的主题（解析 system）
  const resolvedTheme = theme === 'system' ? getSystemTheme() : theme;

  // 设置主题并持久化
  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    applyTheme(newTheme);
  }, []);

  // 切换主题（在 light 和 dark 之间切换）
  const toggleTheme = useCallback(() => {
    const newTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  }, [resolvedTheme, setTheme]);

  // 初始化时应用主题
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // 监听系统主题变化
  useEffect(() => {
    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = () => {
      applyTheme('system');
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  return {
    theme,           // 当前设置的主题（可能是 'system'）
    resolvedTheme,   // 实际应用的主题（'light' 或 'dark'）
    setTheme,        // 设置主题
    toggleTheme,     // 切换主题
    isDark: resolvedTheme === 'dark',
  };
}
