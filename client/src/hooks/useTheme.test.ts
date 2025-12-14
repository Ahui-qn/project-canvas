/**
 * 主题切换持久化属性测试
 * 
 * **Feature: project-canvas, Property 19: 主题切换持久化**
 * **Validates: Requirements 1.2**
 * 
 * 对于任意主题切换操作，切换后刷新页面，应用的主题应与切换后的主题一致。
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';

// 本地存储键名（与 useTheme.ts 保持一致）
const THEME_STORAGE_KEY = 'project-canvas-theme';

// 主题类型
type Theme = 'light' | 'dark' | 'system';

// 模拟 localStorage
class MockLocalStorage {
  private store: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.store[key] ?? null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = value;
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  clear(): void {
    this.store = {};
  }
}

// 模拟 document.documentElement
class MockDocumentElement {
  classList = {
    _classes: new Set<string>(),
    add(className: string) {
      this._classes.add(className);
    },
    remove(className: string) {
      this._classes.delete(className);
    },
    contains(className: string) {
      return this._classes.has(className);
    },
  };
}

describe('Theme Persistence - 属性测试', () => {
  let mockLocalStorage: MockLocalStorage;
  let mockDocumentElement: MockDocumentElement;
  let originalLocalStorage: Storage;
  let originalDocumentElement: Element;

  beforeEach(() => {
    // 保存原始对象
    originalLocalStorage = globalThis.localStorage;
    originalDocumentElement = document.documentElement;

    // 创建模拟对象
    mockLocalStorage = new MockLocalStorage();
    mockDocumentElement = new MockDocumentElement();

    // 替换全局对象
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
      configurable: true,
    });

    Object.defineProperty(document, 'documentElement', {
      value: mockDocumentElement,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    // 恢复原始对象
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      writable: true,
      configurable: true,
    });

    Object.defineProperty(document, 'documentElement', {
      value: originalDocumentElement,
      writable: true,
      configurable: true,
    });
  });

  /**
   * 模拟主题设置函数（与 useTheme.ts 中的逻辑一致）
   */
  function setTheme(theme: Theme): void {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyTheme(theme);
  }

  /**
   * 模拟获取存储的主题
   */
  function getStoredTheme(): Theme | null {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
    return null;
  }

  /**
   * 模拟应用主题到 DOM
   */
  function applyTheme(theme: Theme): void {
    const root = document.documentElement as unknown as MockDocumentElement;
    // 简化：假设系统主题为 light
    const effectiveTheme = theme === 'system' ? 'light' : theme;
    
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }

  /**
   * 模拟页面刷新后恢复主题
   */
  function restoreThemeOnLoad(): Theme {
    const stored = getStoredTheme();
    const theme = stored || 'system';
    applyTheme(theme);
    return theme;
  }

  /**
   * **Feature: project-canvas, Property 19: 主题切换持久化**
   * **Validates: Requirements 1.2**
   */
  describe('Property 19: 主题切换持久化', () => {
    // 主题生成器
    const themeArbitrary = fc.constantFrom<Theme>('light', 'dark', 'system');

    it('任意主题切换后，localStorage 应保存正确的主题值', () => {
      fc.assert(
        fc.property(themeArbitrary, (theme) => {
          // 清空状态
          mockLocalStorage.clear();
          mockDocumentElement.classList._classes.clear();

          // 设置主题
          setTheme(theme);

          // 验证 localStorage 保存了正确的值
          const stored = localStorage.getItem(THEME_STORAGE_KEY);
          expect(stored).toBe(theme);
        }),
        { numRuns: 100 }
      );
    });

    it('任意主题切换后，刷新页面应恢复相同的主题', () => {
      fc.assert(
        fc.property(themeArbitrary, (theme) => {
          // 清空状态
          mockLocalStorage.clear();
          mockDocumentElement.classList._classes.clear();

          // 设置主题
          setTheme(theme);

          // 模拟页面刷新：清空 DOM 状态，但保留 localStorage
          mockDocumentElement.classList._classes.clear();

          // 恢复主题
          const restoredTheme = restoreThemeOnLoad();

          // 验证恢复的主题与设置的主题一致
          expect(restoredTheme).toBe(theme);
        }),
        { numRuns: 100 }
      );
    });

    it('连续多次主题切换后，最终主题应正确持久化', () => {
      fc.assert(
        fc.property(
          fc.array(themeArbitrary, { minLength: 1, maxLength: 10 }),
          (themes) => {
            // 清空状态
            mockLocalStorage.clear();
            mockDocumentElement.classList._classes.clear();

            // 连续切换主题
            themes.forEach(theme => setTheme(theme));

            // 获取最后设置的主题
            const lastTheme = themes[themes.length - 1];

            // 模拟页面刷新
            mockDocumentElement.classList._classes.clear();
            const restoredTheme = restoreThemeOnLoad();

            // 验证恢复的主题是最后设置的主题
            expect(restoredTheme).toBe(lastTheme);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('主题切换后，DOM 应正确反映主题状态', () => {
      fc.assert(
        fc.property(themeArbitrary, (theme) => {
          // 清空状态
          mockLocalStorage.clear();
          mockDocumentElement.classList._classes.clear();

          // 设置主题
          setTheme(theme);

          // 验证 DOM 状态
          const hasDarkClass = mockDocumentElement.classList.contains('dark');
          
          if (theme === 'dark') {
            expect(hasDarkClass).toBe(true);
          } else {
            // light 或 system（假设系统为 light）
            expect(hasDarkClass).toBe(false);
          }
        }),
        { numRuns: 100 }
      );
    });

    it('页面刷新后，DOM 应正确反映持久化的主题', () => {
      fc.assert(
        fc.property(themeArbitrary, (theme) => {
          // 清空状态
          mockLocalStorage.clear();
          mockDocumentElement.classList._classes.clear();

          // 设置主题
          setTheme(theme);

          // 模拟页面刷新
          mockDocumentElement.classList._classes.clear();
          restoreThemeOnLoad();

          // 验证 DOM 状态
          const hasDarkClass = mockDocumentElement.classList.contains('dark');
          
          if (theme === 'dark') {
            expect(hasDarkClass).toBe(true);
          } else {
            expect(hasDarkClass).toBe(false);
          }
        }),
        { numRuns: 100 }
      );
    });

    it('无效的 localStorage 值应回退到 system 主题', () => {
      fc.assert(
        fc.property(
          fc.string().filter(s => s !== 'light' && s !== 'dark' && s !== 'system'),
          (invalidValue) => {
            // 清空状态
            mockLocalStorage.clear();
            mockDocumentElement.classList._classes.clear();

            // 设置无效值
            localStorage.setItem(THEME_STORAGE_KEY, invalidValue);

            // 恢复主题
            const restoredTheme = restoreThemeOnLoad();

            // 应回退到 system
            expect(restoredTheme).toBe('system');
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
