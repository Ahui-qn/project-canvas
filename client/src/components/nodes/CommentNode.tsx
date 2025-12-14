/**
 * CommentNode 组件
 * 
 * 定点批注节点组件，支持：
 * - 点击画布创建评论点
 * - 展开/折叠评论输入框
 * - 保存评论内容
 * - 显示评论数量指示器
 * 
 * 需求: 9.1, 9.2, 9.3, 9.4, 9.5
 */

import { memo, useCallback, useState, useRef, useEffect } from 'react';
import { useReactFlow } from '@xyflow/react';
import { motion, AnimatePresence } from 'framer-motion';
import type { CommentNodeData, Comment } from '../../types';

// 评论节点 Props
export interface CommentNodeProps {
  id: string;
  data: CommentNodeData;
  selected?: boolean;
}

// 生成评论 ID
function generateCommentId(): string {
  return `comment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 图钉图标组件 - 需求 9.5
 */
function PinIcon({ className = '' }: { className?: string }) {
  return (
    <svg 
      className={className} 
      viewBox="0 0 24 24" 
      fill="currentColor"
    >
      <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
    </svg>
  );
}

/**
 * CommentNode 组件
 */
function CommentNodeComponent({ id, data, selected }: CommentNodeProps) {
  const { comments = [], isExpanded = false } = data;
  const [localExpanded, setLocalExpanded] = useState(isExpanded);
  const [newComment, setNewComment] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { setNodes } = useReactFlow();

  // 同步外部展开状态
  useEffect(() => {
    setLocalExpanded(isExpanded);
  }, [isExpanded]);

  // 展开时聚焦输入框
  useEffect(() => {
    if (localExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [localExpanded]);

  // 切换展开/折叠状态 - 需求 9.3
  const handleToggleExpand = useCallback(() => {
    const newExpanded = !localExpanded;
    setLocalExpanded(newExpanded);
    
    // 更新节点数据
    setNodes(nodes => nodes.map(node => {
      if (node.id === id) {
        return {
          ...node,
          data: {
            ...node.data,
            isExpanded: newExpanded,
          },
        };
      }
      return node;
    }));
  }, [id, localExpanded, setNodes]);

  // 添加评论 - 需求 9.4
  const handleAddComment = useCallback(() => {
    if (!newComment.trim()) return;

    const comment: Comment = {
      id: generateCommentId(),
      content: newComment.trim(),
      createdAt: new Date().toISOString(),
    };

    setNodes(nodes => nodes.map(node => {
      if (node.id === id) {
        const nodeData = node.data as CommentNodeData;
        return {
          ...node,
          data: {
            ...nodeData,
            comments: [...(nodeData.comments || []), comment],
          },
        };
      }
      return node;
    }));

    setNewComment('');
  }, [id, newComment, setNodes]);

  // 删除评论
  const handleDeleteComment = useCallback((commentId: string) => {
    setNodes(nodes => nodes.map(node => {
      if (node.id === id) {
        const nodeData = node.data as CommentNodeData;
        return {
          ...node,
          data: {
            ...nodeData,
            comments: nodeData.comments.filter(c => c.id !== commentId),
          },
        };
      }
      return node;
    }));
  }, [id, setNodes]);

  // 处理键盘事件
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
    if (e.key === 'Escape') {
      setLocalExpanded(false);
    }
  }, [handleAddComment]);

  // 评论数量
  const commentCount = comments.length;

  return (
    <div className="relative">
      {/* 图钉图标 - 需求 9.5 */}
      <motion.button
        onClick={handleToggleExpand}
        className={`
          relative w-8 h-8 rounded-full
          flex items-center justify-center
          transition-colors duration-200
          ${localExpanded 
            ? 'bg-accent text-white shadow-lg' 
            : 'bg-surface text-accent border border-border shadow-md hover:bg-surface-hover'
          }
          ${selected ? 'ring-2 ring-accent ring-offset-2 ring-offset-canvas-bg' : ''}
        `}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        title={localExpanded ? '折叠评论' : '展开评论'}
      >
        <PinIcon className="w-4 h-4" />
        
        {/* 评论数量指示器 - 需求 9.4 */}
        {commentCount > 0 && !localExpanded && (
          <span className="
            absolute -top-1 -right-1
            min-w-[18px] h-[18px] px-1
            bg-status-high-priority text-white
            text-xs font-medium
            rounded-full flex items-center justify-center
          ">
            {commentCount > 99 ? '99+' : commentCount}
          </span>
        )}
      </motion.button>

      {/* 展开的评论面板 - 需求 9.3 */}
      <AnimatePresence>
        {localExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -10 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="
              absolute top-10 left-0 z-50
              w-64 max-h-80
              bg-surface border border-border rounded-lg shadow-xl
              overflow-hidden
            "
          >
            {/* 评论列表 */}
            <div className="max-h-48 overflow-y-auto">
              {comments.length === 0 ? (
                <div className="p-3 text-center text-text-muted text-sm">
                  暂无评论
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {comments.map((comment) => (
                    <div key={comment.id} className="p-3 group">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm text-text flex-1 break-words">
                          {comment.content}
                        </p>
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="
                            opacity-0 group-hover:opacity-100
                            p-1 rounded text-text-muted hover:text-status-high-priority
                            transition-opacity duration-200
                          "
                          title="删除评论"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <time className="text-xs text-text-muted mt-1 block">
                        {new Date(comment.createdAt).toLocaleString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 评论输入框 - 需求 9.3 */}
            <div className="p-2 border-t border-border bg-surface/50">
              <textarea
                ref={inputRef}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入评论... (Enter 发送)"
                className="
                  w-full px-2 py-1.5 text-sm
                  bg-canvas-bg border border-border rounded
                  text-text placeholder-text-muted
                  resize-none outline-none
                  focus:border-accent focus:ring-1 focus:ring-accent
                "
                rows={2}
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                  className="
                    px-3 py-1 text-sm font-medium
                    bg-accent text-white rounded
                    hover:bg-accent/90
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-colors duration-200
                  "
                >
                  发送
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// 使用 memo 优化性能
export const CommentNode = memo(CommentNodeComponent);

// 导出获取节点数据的辅助函数
export function getCommentNodeData(): CommentNodeData {
  return {
    comments: [],
    isExpanded: true, // 新创建的评论节点默认展开
  };
}

export default CommentNode;
