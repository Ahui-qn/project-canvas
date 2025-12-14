/**
 * StatusTagMenu 组件
 * 
 * 状态标签右键菜单组件，支持：
 * - 右键菜单显示标签选项
 * - 高优🔴、进行中🟡、完成🟢
 * - 移除标签选项
 * 
 * 需求: 7.1
 */

import { memo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { StatusTag } from '../../types';

// 状态标签配置
export const STATUS_TAG_OPTIONS: Array<{
  value: StatusTag | null;
  label: string;
  emoji: string;
  color: string;
}> = [
  { value: 'high-priority', label: '高优', emoji: '🔴', color: 'bg-status-high-priority' },
  { value: 'in-progress', label: '进行中', emoji: '🟡', color: 'bg-status-in-progress' },
  { value: 'completed', label: '完成', emoji: '🟢', color: 'bg-status-completed' },
  { value: null, label: '移除标签', emoji: '❌', color: '' },
];

// 组件 Props 接口
export interface StatusTagMenuProps {
  visible: boolean;
  position: { x: number; y: number };
  currentTag?: StatusTag;
  onSelect: (tag: StatusTag | null) => void;
  onClose: () => void;
}

/**
 * StatusTagMenu 组件
 */
function StatusTagMenuComponent({
  visible,
  position,
  currentTag,
  onSelect,
  onClose,
}: StatusTagMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭菜单
  useEffect(() => {
    if (!visible) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // 延迟添加事件监听，避免立即触发
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [visible, onClose]);

  // 处理选项点击
  const handleOptionClick = useCallback((tag: StatusTag | null) => {
    onSelect(tag);
    onClose();
  }, [onSelect, onClose]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="fixed z-[100] glass rounded-lg shadow-xl py-1 min-w-[140px]"
          style={{
            left: position.x,
            top: position.y,
          }}
        >
          {/* 菜单标题 */}
          <div className="px-3 py-1.5 text-xs text-text-muted border-b border-border">
            状态标签
          </div>

          {/* 标签选项 */}
          {STATUS_TAG_OPTIONS.map((option) => (
            <button
              key={option.value ?? 'remove'}
              onClick={() => handleOptionClick(option.value)}
              className={`
                w-full px-3 py-2 flex items-center gap-2
                text-sm text-text hover:bg-surface-hover
                transition-colors duration-150
                ${currentTag === option.value ? 'bg-accent/10' : ''}
              `}
            >
              <span className="text-base">{option.emoji}</span>
              <span>{option.label}</span>
              {currentTag === option.value && option.value !== null && (
                <span className="ml-auto text-accent">✓</span>
              )}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// 使用 memo 优化性能
export const StatusTagMenu = memo(StatusTagMenuComponent);

export default StatusTagMenu;
