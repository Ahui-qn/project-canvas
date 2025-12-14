/**
 * LabeledEdge 组件
 * 
 * 自定义连线组件，支持：
 * - 贝塞尔曲线渲染
 * - 双击添加/编辑文字标签
 * - 选中状态高亮
 * - 删除功能
 * 
 * 需求: 8.1, 8.2, 8.3, 8.4, 8.5
 */

import { memo, useState, useCallback, useRef, useEffect } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  useReactFlow,
  type EdgeProps,
} from '@xyflow/react';

// 连线数据接口
export interface LabeledEdgeData {
  label?: string;
}

/**
 * LabeledEdge 组件
 */
function LabeledEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}: EdgeProps) {
  const { setEdges } = useReactFlow();
  const [isEditing, setIsEditing] = useState(false);
  const [labelText, setLabelText] = useState((data as LabeledEdgeData)?.label || '');
  const inputRef = useRef<HTMLInputElement>(null);

  // 计算贝塞尔曲线路径 - 需求 8.2
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // 双击进入编辑模式 - 需求 8.3
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  }, []);

  // 保存标签
  const saveLabel = useCallback(() => {
    setIsEditing(false);
    setEdges(edges => edges.map(edge => {
      if (edge.id === id) {
        return {
          ...edge,
          data: {
            ...edge.data,
            label: labelText.trim() || undefined,
          },
        };
      }
      return edge;
    }));
  }, [id, labelText, setEdges]);

  // 处理输入框失焦
  const handleBlur = useCallback(() => {
    saveLabel();
  }, [saveLabel]);

  // 处理键盘事件
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveLabel();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setLabelText((data as LabeledEdgeData)?.label || '');
    }
  }, [saveLabel, data]);

  // 编辑模式下聚焦输入框
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // 同步外部数据变化
  useEffect(() => {
    if (!isEditing) {
      setLabelText((data as LabeledEdgeData)?.label || '');
    }
  }, [data, isEditing]);

  const label = (data as LabeledEdgeData)?.label;

  return (
    <>
      {/* 贝塞尔曲线 - 需求 8.2 */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: selected ? 'var(--accent)' : 'var(--border)',
          strokeWidth: selected ? 2 : 1.5,
          transition: 'stroke 0.2s, stroke-width 0.2s',
        }}
      />

      {/* 标签渲染器 */}
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan"
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
          onDoubleClick={handleDoubleClick}
        >
          {isEditing ? (
            // 编辑模式 - 需求 8.3
            <input
              ref={inputRef}
              type="text"
              value={labelText}
              onChange={(e) => setLabelText(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="
                px-2 py-1 text-xs rounded
                bg-surface border border-accent
                text-text outline-none
                min-w-[80px] text-center
              "
              placeholder="输入标签..."
            />
          ) : label ? (
            // 显示标签
            <div
              className={`
                px-2 py-1 text-xs rounded
                bg-surface/90 backdrop-blur-sm
                border transition-all duration-200
                cursor-pointer select-none
                ${selected ? 'border-accent text-accent' : 'border-border text-text-secondary'}
                hover:border-accent hover:text-accent
              `}
              title="双击编辑标签"
            >
              {label}
            </div>
          ) : selected ? (
            // 选中但无标签时显示提示
            <div
              className="
                px-2 py-1 text-xs rounded
                bg-surface/50 backdrop-blur-sm
                border border-dashed border-accent/50
                text-text-muted cursor-pointer
              "
              title="双击添加标签"
            >
              双击添加标签
            </div>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

// 使用 memo 优化性能
export const LabeledEdge = memo(LabeledEdgeComponent);

export default LabeledEdge;
