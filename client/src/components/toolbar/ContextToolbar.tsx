/**
 * ContextToolbar 组件
 * 
 * 上下文悬浮工具栏，选中节点时显示
 * - 胶囊形悬浮工具栏 UI
 * - 玻璃拟态效果（backdrop-blur-xl, 80% 透明度）
 * - 弹簧动画（Framer Motion）
 * 
 * 需求: 6.1, 6.2
 */

import { motion, AnimatePresence } from 'framer-motion';
import type { ToolbarAction } from '../../types';

// 工具栏按钮配置
interface ToolbarButton {
  action: ToolbarAction;
  icon: React.ReactNode;
  label: string;
}

// 通用按钮配置
const COMMON_BUTTONS: ToolbarButton[] = [
  {
    action: 'copy',
    label: '复制',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    action: 'enlarge',
    label: '放大',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
      </svg>
    ),
  },
  {
    action: 'download',
    label: '下载',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
    ),
  },
  {
    action: 'comment',
    label: '评论',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
  {
    action: 'bringToFront',
    label: '置顶',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 11l7-7 7 7M5 19l7-7 7 7" />
      </svg>
    ),
  },
  {
    action: 'sendToBack',
    label: '置底',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 13l-7 7-7-7m14-8l-7 7-7-7" />
      </svg>
    ),
  },
  {
    action: 'delete',
    label: '删除',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    ),
  },
];

// 裁剪按钮（图片节点专用）
const CROP_BUTTON: ToolbarButton = {
  action: 'crop',
  label: '裁剪',
  icon: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 7h10v10M7 17V7m10 10V7M3 7h4m10 0h4M7 21v-4m0-10V3m10 18v-4" />
    </svg>
  ),
};

// 所有按钮映射
const ALL_BUTTONS: Record<ToolbarAction, ToolbarButton> = {
  copy: COMMON_BUTTONS[0],
  enlarge: COMMON_BUTTONS[1],
  download: COMMON_BUTTONS[2],
  comment: COMMON_BUTTONS[3],
  bringToFront: COMMON_BUTTONS[4],
  sendToBack: COMMON_BUTTONS[5],
  delete: COMMON_BUTTONS[6],
  crop: CROP_BUTTON,
};

// 组件 Props 接口
export interface ContextToolbarProps {
  /** 是否显示工具栏 */
  visible: boolean;
  /** 工具栏位置（画布坐标） */
  position: { x: number; y: number };
  /** 允许的操作列表 */
  actions: ToolbarAction[];
  /** 操作回调 */
  onAction: (action: ToolbarAction) => void;
}

/**
 * 弹簧动画配置
 */
const springConfig = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 30,
  mass: 1,
};

/**
 * 上下文工具栏组件
 */
export function ContextToolbar({
  visible,
  position,
  actions,
  onAction,
}: ContextToolbarProps) {
  // 过滤出需要显示的按钮
  const buttons = actions
    .map(action => ALL_BUTTONS[action])
    .filter(Boolean);

  return (
    <AnimatePresence>
      {visible && buttons.length > 0 && (
        <motion.div
          // 初始状态
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          // 动画目标状态
          animate={{ opacity: 1, scale: 1, y: 0 }}
          // 退出状态
          exit={{ opacity: 0, scale: 0.8, y: 10 }}
          // 弹簧动画配置
          transition={springConfig}
          // 定位样式
          style={{
            position: 'absolute',
            left: position.x,
            top: position.y,
            transform: 'translateX(-50%)',
            zIndex: 1000,
          }}
          // 玻璃拟态效果 - 需求 6.2
          className="
            flex items-center gap-1 px-2 py-1.5
            rounded-full
            bg-surface/80 backdrop-blur-xl
            border border-border/50
            shadow-lg shadow-black/10
          "
        >
          {buttons.map((button, index) => (
            <motion.button
              key={button.action}
              // 按钮入场动画（错开）
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                ...springConfig,
                delay: index * 0.02,
              }}
              onClick={() => onAction(button.action)}
              className="
                p-2 rounded-full
                text-text/70 hover:text-text
                hover:bg-accent/10
                transition-colors duration-150
                focus:outline-none focus:ring-2 focus:ring-accent/50
              "
              title={button.label}
              aria-label={button.label}
            >
              {button.icon}
            </motion.button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ContextToolbar;
