/**
 * GroupNode 组件
 * 
 * 分组节点组件，支持：
 * - 将多个节点编组
 * - 拖拽组同时移动所有子节点
 * - 双击进入组编辑模式
 * - 显示组边框和标签
 * 
 * 需求: 10.1, 10.2, 10.3, 10.4, 10.5
 */

import { memo, useCallback, useState, useEffect } from 'react';
import { Handle, Position, NodeResizer, useReactFlow } from '@xyflow/react';
import type { GroupNodeData } from '../../types';

// 分组节点 Props
export interface GroupNodeProps {
  id: string;
  data: GroupNodeData;
  selected?: boolean;
}

/**
 * GroupNode 组件
 */
function GroupNodeComponent({ id, data, selected }: GroupNodeProps) {
  const { label, childIds } = data;
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(label || '');
  const { setNodes } = useReactFlow();

  // 同步外部 label 变化
  useEffect(() => {
    setEditLabel(label || '');
  }, [label]);

  // 双击进入编辑模式 - 需求 10.4
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditLabel(label || '');
  }, [label]);

  // 处理标签输入变化
  const handleLabelChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEditLabel(e.target.value);
  }, []);

  // 保存标签更新
  const saveLabel = useCallback((newLabel: string) => {
    setNodes(nds => nds.map(node => {
      if (node.id === id) {
        return {
          ...node,
          data: {
            ...node.data,
            label: newLabel,
          },
        };
      }
      return node;
    }));
  }, [id, setNodes]);

  // 处理标签输入完成
  const handleLabelBlur = useCallback(() => {
    setIsEditing(false);
    saveLabel(editLabel);
  }, [editLabel, saveLabel]);

  // 处理键盘事件
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setIsEditing(false);
      saveLabel(editLabel);
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditLabel(label || '');
    }
  }, [label, editLabel, saveLabel]);

  return (
    <div
      className={`
        relative
        min-w-[200px] min-h-[150px]
        w-full h-full
        rounded-lg
        border-2 border-dashed
        ${selected ? 'border-accent bg-accent/5' : 'border-border bg-surface/30'}
        transition-colors duration-200
      `}
      data-testid={`group-node-${id}`}
      onDoubleClick={handleDoubleClick}
    >
      {/* 节点调整大小控件 */}
      <NodeResizer
        minWidth={200}
        minHeight={150}
        isVisible={selected}
        lineClassName="!border-accent"
        handleClassName="!w-3 !h-3 !bg-accent !border-2 !border-surface !rounded-sm"
      />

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

      {/* 分组标签 */}
      <div className="absolute -top-6 left-2 flex items-center gap-2">
        {isEditing ? (
          <input
            type="text"
            value={editLabel}
            onChange={handleLabelChange}
            onBlur={handleLabelBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            className="
              px-2 py-0.5 text-sm
              bg-surface border border-border rounded
              text-text focus:outline-none focus:ring-1 focus:ring-accent
            "
            placeholder="分组名称"
          />
        ) : (
          <span className="text-sm text-text-muted font-medium">
            {label || '分组'}
          </span>
        )}
        <span className="text-xs text-text-muted">
          ({childIds?.length || 0} 个节点)
        </span>
      </div>

      {/* 分组内容区域提示 */}
      {(!childIds || childIds.length === 0) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-sm text-text-muted">
            拖拽节点到此处
          </span>
        </div>
      )}
    </div>
  );
}

// 使用 memo 优化性能
export const GroupNode = memo(GroupNodeComponent);

export default GroupNode;
