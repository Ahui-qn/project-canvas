/**
 * RichTextNode 组件
 * 
 * 富文本节点组件，支持：
 * - 双击画布创建富文本节点
 * - 所见即所得编辑器
 * - Markdown 语法支持
 * - 粗体、斜体、标题、列表格式
 * - 便利贴背景色功能
 * 
 * 需求: 5.1, 5.2, 5.3, 5.4
 */

import { memo, useCallback, useState, useEffect, useRef } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import type { RichTextNodeData } from '../../types';

// 富文本节点 Props
export interface RichTextNodeProps {
  id: string;
  data: RichTextNodeData;
  selected?: boolean;
}

// 预定义的便利贴背景色 - 需求 5.4
export const STICKY_NOTE_COLORS = [
  { name: '透明', value: 'transparent' },
  { name: '黄色', value: '#fef3c7' },
  { name: '绿色', value: '#d1fae5' },
  { name: '蓝色', value: '#dbeafe' },
  { name: '粉色', value: '#fce7f3' },
  { name: '紫色', value: '#ede9fe' },
  { name: '橙色', value: '#ffedd5' },
] as const;

// 深色模式下的便利贴背景色
export const STICKY_NOTE_COLORS_DARK = [
  { name: '透明', value: 'transparent' },
  { name: '黄色', value: '#78350f' },
  { name: '绿色', value: '#064e3b' },
  { name: '蓝色', value: '#1e3a8a' },
  { name: '粉色', value: '#831843' },
  { name: '紫色', value: '#4c1d95' },
  { name: '橙色', value: '#7c2d12' },
] as const;

/**
 * 格式化工具栏组件
 */
interface FormatToolbarProps {
  editor: ReturnType<typeof useEditor>;
  onColorChange: (color: string) => void;
  currentColor: string;
  isDark: boolean;
}

function FormatToolbar({ editor, onColorChange, currentColor, isDark }: FormatToolbarProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭颜色选择器
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(event.target as Node)) {
        setShowColorPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!editor) return null;

  const colors = isDark ? STICKY_NOTE_COLORS_DARK : STICKY_NOTE_COLORS;

  return (
    <div className="flex items-center gap-1 px-2 py-1 border-b border-border bg-surface/50">
      {/* 粗体 - 需求 5.3 */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={`p-1 rounded text-xs font-bold hover:bg-surface-hover ${
          editor.isActive('bold') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="粗体 (Ctrl+B)"
      >
        B
      </button>

      {/* 斜体 - 需求 5.3 */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`p-1 rounded text-xs italic hover:bg-surface-hover ${
          editor.isActive('italic') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="斜体 (Ctrl+I)"
      >
        I
      </button>

      <div className="w-px h-4 bg-border mx-1" />

      {/* 标题 - 需求 5.3 */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`p-1 rounded text-xs hover:bg-surface-hover ${
          editor.isActive('heading', { level: 1 }) ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="标题 1"
      >
        H1
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`p-1 rounded text-xs hover:bg-surface-hover ${
          editor.isActive('heading', { level: 2 }) ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="标题 2"
      >
        H2
      </button>

      <div className="w-px h-4 bg-border mx-1" />

      {/* 列表 - 需求 5.3 */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`p-1 rounded text-xs hover:bg-surface-hover ${
          editor.isActive('bulletList') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="无序列表 (输入 - 或 * 开头)"
      >
        •
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`p-1 rounded text-xs hover:bg-surface-hover ${
          editor.isActive('orderedList') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="有序列表 (输入 1. 开头)"
      >
        1.
      </button>

      <div className="w-px h-4 bg-border mx-1" />

      {/* 引用和代码 */}
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={`p-1 rounded text-xs hover:bg-surface-hover ${
          editor.isActive('blockquote') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="引用 (输入 > 开头)"
      >
        "
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleCode().run()}
        className={`p-1 rounded text-xs font-mono hover:bg-surface-hover ${
          editor.isActive('code') ? 'bg-accent/20 text-accent' : 'text-text-secondary'
        }`}
        title="行内代码 (输入 `代码`)"
      >
        {'</>'}
      </button>

      <div className="w-px h-4 bg-border mx-1" />

      {/* 背景色选择器 - 需求 5.4 */}
      <div className="relative" ref={colorPickerRef}>
        <button
          type="button"
          onClick={() => setShowColorPicker(!showColorPicker)}
          className="p-1 rounded text-xs hover:bg-surface-hover flex items-center gap-1"
          title="背景色"
        >
          <span
            className="w-4 h-4 rounded border border-border"
            style={{ backgroundColor: currentColor === 'transparent' ? 'var(--surface)' : currentColor }}
          />
        </button>
        {showColorPicker && (
          <div className="absolute top-full left-0 mt-1 p-2 bg-surface border border-border rounded-lg shadow-lg z-50 flex gap-1">
            {colors.map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => {
                  onColorChange(color.value);
                  setShowColorPicker(false);
                }}
                className={`w-6 h-6 rounded border ${
                  currentColor === color.value ? 'border-accent ring-2 ring-accent/30' : 'border-border'
                } hover:scale-110 transition-transform`}
                style={{ 
                  backgroundColor: color.value === 'transparent' ? 'var(--surface)' : color.value,
                  backgroundImage: color.value === 'transparent' 
                    ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)'
                    : 'none',
                  backgroundSize: '8px 8px',
                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
                }}
                title={color.name}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * RichTextNode 组件
 */
function RichTextNodeComponent({ id, data, selected }: RichTextNodeProps) {
  const { content, backgroundColor = 'transparent', statusTag } = data;
  const [isEditing, setIsEditing] = useState(false);
  const [localContent, setLocalContent] = useState(content);
  const [localBgColor, setLocalBgColor] = useState(backgroundColor);
  const [isDark, setIsDark] = useState(false);
  const { setNodes } = useReactFlow();

  // 检测深色模式
  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // 初始化 Tiptap 编辑器 - 需求 5.2, 5.3
  // StarterKit 包含以下 Markdown 语法支持：
  // - **粗体** 或 __粗体__
  // - *斜体* 或 _斜体_
  // - # 标题1, ## 标题2, ### 标题3
  // - - 无序列表 或 * 无序列表
  // - 1. 有序列表
  // - > 引用
  // - ``` 代码块
  // - `行内代码`
  // - --- 分割线
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // 支持 Markdown 语法 - 需求 5.2
        heading: {
          levels: [1, 2, 3],
        },
        // 启用粗体 - 需求 5.3
        bold: {},
        // 启用斜体 - 需求 5.3
        italic: {},
        // 启用无序列表 - 需求 5.3
        bulletList: {},
        // 启用有序列表 - 需求 5.3
        orderedList: {},
        // 启用代码块
        codeBlock: {},
        // 启用引用
        blockquote: {},
      }),
      // 占位符
      Placeholder.configure({
        placeholder: '输入内容... (支持 Markdown 语法)',
      }),
      // 排版增强（自动转换引号、破折号等）
      Typography,
    ],
    content: localContent,
    editable: isEditing,
    onUpdate: ({ editor }) => {
      setLocalContent(editor.getHTML());
    },
  });

  // 同步编辑状态到编辑器
  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditing);
      if (isEditing) {
        editor.commands.focus('end');
      }
    }
  }, [editor, isEditing]);

  // 同步外部内容变化
  useEffect(() => {
    if (editor && content !== localContent && !isEditing) {
      editor.commands.setContent(content);
      setLocalContent(content);
    }
  }, [content, editor, isEditing, localContent]);

  // 双击进入编辑模式 - 需求 5.1
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  }, []);

  // 失去焦点时退出编辑模式并保存内容
  const handleBlur = useCallback(() => {
    // 延迟检查，避免点击工具栏时退出编辑
    setTimeout(() => {
      const activeElement = document.activeElement;
      const nodeElement = document.querySelector(`[data-testid="richtext-node-${id}"]`);
      if (nodeElement && !nodeElement.contains(activeElement)) {
        setIsEditing(false);
        // 保存内容到节点数据
        setNodes(nodes => nodes.map(node => {
          if (node.id === id) {
            return {
              ...node,
              data: {
                ...node.data,
                content: localContent,
              },
            };
          }
          return node;
        }));
      }
    }, 100);
  }, [id, localContent, setNodes]);

  // 处理背景色变化 - 需求 5.4
  const handleColorChange = useCallback((color: string) => {
    setLocalBgColor(color);
    // 更新节点数据以持久化背景色
    setNodes(nodes => nodes.map(node => {
      if (node.id === id) {
        return {
          ...node,
          data: {
            ...node.data,
            backgroundColor: color,
          },
        };
      }
      return node;
    }));
  }, [id, setNodes]);

  // 状态标签颜色映射
  const statusColors: Record<string, string> = {
    'high-priority': 'bg-status-high-priority',
    'in-progress': 'bg-status-in-progress',
    'completed': 'bg-status-completed',
  };

  // 计算背景样式
  const bgStyle = localBgColor === 'transparent' 
    ? {} 
    : { backgroundColor: localBgColor };

  return (
    <div
      className={`
        node-card relative overflow-hidden
        ${selected ? 'node-selected' : ''}
        min-w-[200px] min-h-[100px]
        ${isEditing ? 'ring-2 ring-accent' : ''}
      `}
      style={bgStyle}
      data-testid={`richtext-node-${id}`}
      onDoubleClick={handleDoubleClick}
      onBlur={handleBlur}
    >
      {/* 连接点 */}
      <Handle
        type="target"
        position={Position.Left}
        className={`
          !w-4 !h-4 !bg-accent !border-2 !border-surface !rounded-full
          !-left-2 transition-all duration-200
          ${selected ? '!opacity-100 !scale-100' : '!opacity-0 !scale-75'}
          hover:!scale-125 hover:!bg-accent/80
        `}
      />
      <Handle
        type="source"
        position={Position.Right}
        className={`
          !w-4 !h-4 !bg-accent !border-2 !border-surface !rounded-full
          !-right-2 transition-all duration-200
          ${selected ? '!opacity-100 !scale-100' : '!opacity-0 !scale-75'}
          hover:!scale-125 hover:!bg-accent/80
        `}
      />

      {/* 状态标签 */}
      {statusTag && (
        <div
          className={`
            absolute top-2 right-2 z-10
            status-tag ${statusColors[statusTag]}
          `}
          title={statusTag}
        />
      )}

      {/* 格式化工具栏 - 编辑模式下显示 */}
      {isEditing && (
        <FormatToolbar
          editor={editor}
          onColorChange={handleColorChange}
          currentColor={localBgColor}
          isDark={isDark}
        />
      )}

      {/* 编辑器内容区域 */}
      <div 
        className={`
          p-3 prose prose-sm max-w-none
          ${isDark ? 'prose-invert' : ''}
          ${!isEditing ? 'cursor-pointer' : ''}
        `}
      >
        <EditorContent 
          editor={editor} 
          className="outline-none min-h-[60px] [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[60px]"
        />
      </div>

      {/* 非编辑模式下的提示 */}
      {!isEditing && !content && (
        <div className="absolute inset-0 flex items-center justify-center text-text-muted text-sm pointer-events-none">
          双击编辑
        </div>
      )}
    </div>
  );
}

// 使用 memo 优化性能
export const RichTextNode = memo(RichTextNodeComponent);

// 导出获取节点数据的辅助函数
export function getRichTextNodeData(
  content: string = '',
  backgroundColor: string = 'transparent'
): RichTextNodeData {
  return {
    content,
    backgroundColor,
  };
}

export default RichTextNode;
