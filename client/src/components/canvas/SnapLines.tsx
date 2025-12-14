/**
 * SnapLines 组件
 * 
 * 显示节点对齐辅助线
 * - 当节点拖拽接近其他节点边缘时显示红色对齐线
 * 
 * 需求: 2.3
 */

import { useMemo } from 'react';
import { useNodes, useReactFlow, type Node } from '@xyflow/react';

// 对齐阈值（像素）
const SNAP_THRESHOLD = 8;

// 辅助线类型
interface SnapLine {
  type: 'horizontal' | 'vertical';
  position: number;
}

// 组件 Props
interface SnapLinesProps {
  draggingNodeId: string | null;
}

/**
 * 计算节点边界
 */
function getNodeBounds(node: Node) {
  const width = node.measured?.width ?? node.width ?? 100;
  const height = node.measured?.height ?? node.height ?? 100;
  
  return {
    left: node.position.x,
    right: node.position.x + width,
    top: node.position.y,
    bottom: node.position.y + height,
    centerX: node.position.x + width / 2,
    centerY: node.position.y + height / 2,
  };
}

/**
 * 检测对齐并返回辅助线
 */
function detectSnapLines(
  draggingNode: Node,
  otherNodes: Node[],
  threshold: number
): SnapLine[] {
  const lines: SnapLine[] = [];
  const draggingBounds = getNodeBounds(draggingNode);

  for (const node of otherNodes) {
    const bounds = getNodeBounds(node);

    // 垂直对齐检测（左边、右边、中心）
    const verticalAlignments = [
      { dragging: draggingBounds.left, target: bounds.left },
      { dragging: draggingBounds.left, target: bounds.right },
      { dragging: draggingBounds.right, target: bounds.left },
      { dragging: draggingBounds.right, target: bounds.right },
      { dragging: draggingBounds.centerX, target: bounds.centerX },
    ];

    for (const { dragging, target } of verticalAlignments) {
      if (Math.abs(dragging - target) <= threshold) {
        lines.push({ type: 'vertical', position: target });
      }
    }

    // 水平对齐检测（顶部、底部、中心）
    const horizontalAlignments = [
      { dragging: draggingBounds.top, target: bounds.top },
      { dragging: draggingBounds.top, target: bounds.bottom },
      { dragging: draggingBounds.bottom, target: bounds.top },
      { dragging: draggingBounds.bottom, target: bounds.bottom },
      { dragging: draggingBounds.centerY, target: bounds.centerY },
    ];

    for (const { dragging, target } of horizontalAlignments) {
      if (Math.abs(dragging - target) <= threshold) {
        lines.push({ type: 'horizontal', position: target });
      }
    }
  }

  // 去重
  const uniqueLines: SnapLine[] = [];
  const seen = new Set<string>();
  
  for (const line of lines) {
    const key = `${line.type}-${line.position}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueLines.push(line);
    }
  }

  return uniqueLines;
}

/**
 * 对齐辅助线组件
 */
export function SnapLines({ draggingNodeId }: SnapLinesProps) {
  const nodes = useNodes();
  const { getViewport } = useReactFlow();
  const viewport = getViewport();

  const snapLines = useMemo(() => {
    if (!draggingNodeId) return [];

    const draggingNode = nodes.find((n) => n.id === draggingNodeId);
    if (!draggingNode) return [];

    const otherNodes = nodes.filter((n) => n.id !== draggingNodeId);
    return detectSnapLines(draggingNode, otherNodes, SNAP_THRESHOLD);
  }, [draggingNodeId, nodes]);

  if (snapLines.length === 0) return null;

  return (
    <svg
      className="absolute inset-0 pointer-events-none overflow-visible"
      style={{ zIndex: 1000 }}
    >
      {snapLines.map((line, index) => {
        if (line.type === 'vertical') {
          // 垂直线（从画布顶部到底部）
          const x = line.position * viewport.zoom + viewport.x;
          return (
            <line
              key={`v-${index}`}
              x1={x}
              y1={0}
              x2={x}
              y2="100%"
              stroke="var(--snap-line)"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          );
        } else {
          // 水平线（从画布左侧到右侧）
          const y = line.position * viewport.zoom + viewport.y;
          return (
            <line
              key={`h-${index}`}
              x1={0}
              y1={y}
              x2="100%"
              y2={y}
              stroke="var(--snap-line)"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          );
        }
      })}
    </svg>
  );
}

export default SnapLines;
