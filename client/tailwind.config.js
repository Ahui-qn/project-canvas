/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 画布背景色
        'canvas-bg': 'var(--canvas-bg)',
        // 表面/卡片背景色
        'surface': {
          DEFAULT: 'var(--surface)',
          hover: 'var(--surface-hover)',
        },
        // 边框颜色
        'border': 'var(--border)',
        // 强调色
        'accent': {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
        },
        // 文本颜色
        'text': {
          DEFAULT: 'var(--text)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        // 网格颜色
        'grid': 'var(--grid)',
        // 状态标签颜色
        'status': {
          'high-priority': 'var(--status-high-priority)',
          'in-progress': 'var(--status-in-progress)',
          'completed': 'var(--status-completed)',
        },
      },
      // 玻璃拟态效果
      backdropBlur: {
        'xl': '24px',
      },
      // 主题过渡动画
      transitionDuration: {
        'theme': '300ms',
      },
    },
  },
  plugins: [],
}
