/**
 * 全局搜索框组件
 * 
 * 功能：
 * - Cmd+F / Ctrl+F 唤起搜索框
 * - Escape 关闭搜索框
 * - 实时搜索文本节点和批注内容
 * - 高亮显示匹配项
 * - 点击结果跳转到对应节点
 * 
 * 需求: 12.1, 12.2, 12.3, 12.4, 12.5
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReactFlow } from '@xyflow/react';
import { useCanvasStore } from '../../store/canvasStore';
import { searchNodes, highlightKeyword, type SearchResult } from '../../utils/search';

interface SearchBoxProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchBox({ isOpen, onClose }: SearchBoxProps) {
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { nodes } = useCanvasStore();
  const { setCenter, getZoom } = useReactFlow();

  // 搜索逻辑 - 需求 12.2
  useEffect(() => {
    if (keyword.trim()) {
      const searchResults = searchNodes(nodes, keyword);
      setResults(searchResults);
      setSelectedIndex(0);
    } else {
      setResults([]);
      setSelectedIndex(0);
    }
  }, [keyword, nodes]);

  // 打开时聚焦输入框
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen]);

  // 关闭时清空状态 - 需求 12.5
  useEffect(() => {
    if (!isOpen) {
      setKeyword('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // 跳转到节点 - 需求 12.4
  const navigateToNode = useCallback((result: SearchResult) => {
    const zoom = getZoom();
    // 将视图中心移动到节点位置
    setCenter(result.position.x + 100, result.position.y + 50, {
      zoom: Math.max(zoom, 1),
      duration: 500,
    });
    onClose();
  }, [setCenter, getZoom, onClose]);

  // 键盘导航
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Escape':
        // 需求 12.5: Escape 关闭搜索框
        e.preventDefault();
        onClose();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => 
          prev < results.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
        break;
      case 'Enter':
        e.preventDefault();
        if (results[selectedIndex]) {
          navigateToNode(results[selectedIndex]);
        }
        break;
    }
  }, [results, selectedIndex, navigateToNode, onClose]);

  // 获取节点类型显示名称
  const getNodeTypeName = (type: 'richtext' | 'comment') => {
    return type === 'richtext' ? '文本' : '批注';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md"
        >
          <div className="glass rounded-xl shadow-2xl overflow-hidden">
            {/* 搜索输入框 */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              {/* 搜索图标 */}
              <svg
                className="w-5 h-5 text-text-muted flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              
              <input
                ref={inputRef}
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="搜索文本和批注..."
                className="flex-1 bg-transparent text-text placeholder-text-muted outline-none text-base"
              />
              
              {/* 结果数量 - 需求 12.3 */}
              {keyword && (
                <span className="text-sm text-text-muted flex-shrink-0">
                  {results.length} 个结果
                </span>
              )}
              
              {/* 关闭按钮 */}
              <button
                onClick={onClose}
                className="p-1 rounded hover:bg-surface-hover transition-colors"
                title="关闭 (Esc)"
              >
                <svg
                  className="w-4 h-4 text-text-muted"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* 搜索结果列表 */}
            {results.length > 0 && (
              <div className="max-h-64 overflow-y-auto">
                {results.map((result, index) => {
                  const highlighted = highlightKeyword(result.matchedText, keyword);
                  
                  return (
                    <button
                      key={`${result.nodeId}-${index}`}
                      onClick={() => navigateToNode(result)}
                      className={`w-full px-4 py-3 text-left transition-colors flex items-start gap-3 ${
                        index === selectedIndex
                          ? 'bg-accent/10'
                          : 'hover:bg-surface-hover'
                      }`}
                    >
                      {/* 节点类型图标 */}
                      <span className="flex-shrink-0 mt-0.5">
                        {result.nodeType === 'richtext' ? (
                          <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                          </svg>
                        )}
                      </span>
                      
                      <div className="flex-1 min-w-0">
                        {/* 节点类型标签 */}
                        <span className="text-xs text-text-muted">
                          {getNodeTypeName(result.nodeType)}
                        </span>
                        
                        {/* 匹配文本（高亮显示） - 需求 12.3 */}
                        <p className="text-sm text-text truncate mt-0.5">
                          {highlighted.map((part, i) => (
                            <span
                              key={i}
                              className={part.highlighted ? 'bg-accent/30 text-accent font-medium' : ''}
                            >
                              {part.text}
                            </span>
                          ))}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 无结果提示 */}
            {keyword && results.length === 0 && (
              <div className="px-4 py-6 text-center text-text-muted">
                <svg
                  className="w-8 h-8 mx-auto mb-2 opacity-50"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm">未找到匹配的内容</p>
              </div>
            )}

            {/* 快捷键提示 */}
            {!keyword && (
              <div className="px-4 py-3 text-xs text-text-muted flex items-center justify-between border-t border-border">
                <span>输入关键词搜索文本和批注</span>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 bg-surface rounded text-xs">↑↓</kbd>
                  <span>导航</span>
                  <kbd className="px-1.5 py-0.5 bg-surface rounded text-xs">Enter</kbd>
                  <span>跳转</span>
                  <kbd className="px-1.5 py-0.5 bg-surface rounded text-xs">Esc</kbd>
                  <span>关闭</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
