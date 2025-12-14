/**
 * 连线工具函数
 * 
 * 提供连线相关的工具函数：
 * - 生成连线 ID
 * - 创建连线对象
 * - 验证连线
 * - 连线端点计算
 * 
 * 需求: 8.1, 8.2, 8.4, 8.5
 */

import type { Edge, Connection, Node } from '@xyflow/react';

/**
 * 生成唯一的连线 ID
 */
export function generateEdgeId(source: string, target: string): string {
  return `edge-${source}-${target}-${Date.now()}`;
}

/**
 * 从 Connection 创建 Edge 对象
 * 需求 8.1, 8.2
 */
export function createEdgeFromConnection(connection: Connection): Edge | null {
  if (!connection.source || !connection.target) {
    return null;
  }

  return {
    id: generateEdgeId(connection.source, connection.target),
    source: connection.source,
    target: connection.target,
    sourceHandle: connection.sourceHandle ?? undefined,
    targetHandle: connection.targetHandle ?? undefined,
    type: 'labeled', // 使用自定义连线类型
    data: {
      label: undefined,
    },
  };
}

/**
 * 验证连线是否有效
 * - 不允许自连接
 * - 不允许重复连线
 */
export function isValidConnection(
  connection: Connection,
  edges: Edge[]
): boolean {
  // 不允许自连接
  if (connection.source === connection.target) {
    return false;
  }

  // 检查是否已存在相同的连线
  const exists = edges.some(
    edge =>
      edge.source === connection.source &&
      edge.target === connection.target
  );

  return !exists;
}

/**
 * 删除连线
 * 需求 8.5
 * 
 * @param edgeId 要删除的连线 ID
 * @param edges 当前所有连线
 * @returns 删除后的连线数组
 */
export function deleteEdge(edgeId: string, edges: Edge[]): Edge[] {
  return edges.filter(edge => edge.id !== edgeId);
}

/**
 * 检查连线是否存在
 * 需求 8.5 - Property 9: 连线删除完整性
 */
export function edgeExists(edgeId: string, edges: Edge[]): boolean {
  return edges.some(edge => edge.id === edgeId);
}

/**
 * 获取节点的所有连线
 */
export function getNodeEdges(nodeId: string, edges: Edge[]): Edge[] {
  return edges.filter(
    edge => edge.source === nodeId || edge.target === nodeId
  );
}

/**
 * 计算连线端点位置
 * 需求 8.4 - Property 8: 连线端点跟随
 * 
 * 当节点移动时，连线端点应始终位于节点边缘
 * React Flow 会自动处理这个，这个函数用于验证
 */
export interface NodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EdgeEndpoint {
  x: number;
  y: number;
}

/**
 * 检查端点是否在节点边缘
 * 用于属性测试验证
 */
export function isEndpointOnNodeEdge(
  endpoint: EdgeEndpoint,
  nodeBounds: NodeBounds,
  tolerance: number = 2
): boolean {
  const { x, y, width, height } = nodeBounds;
  
  // 检查是否在左边缘
  const onLeftEdge = Math.abs(endpoint.x - x) <= tolerance &&
    endpoint.y >= y - tolerance &&
    endpoint.y <= y + height + tolerance;
  
  // 检查是否在右边缘
  const onRightEdge = Math.abs(endpoint.x - (x + width)) <= tolerance &&
    endpoint.y >= y - tolerance &&
    endpoint.y <= y + height + tolerance;
  
  // 检查是否在上边缘
  const onTopEdge = Math.abs(endpoint.y - y) <= tolerance &&
    endpoint.x >= x - tolerance &&
    endpoint.x <= x + width + tolerance;
  
  // 检查是否在下边缘
  const onBottomEdge = Math.abs(endpoint.y - (y + height)) <= tolerance &&
    endpoint.x >= x - tolerance &&
    endpoint.x <= x + width + tolerance;
  
  return onLeftEdge || onRightEdge || onTopEdge || onBottomEdge;
}

/**
 * 获取节点边界
 */
export function getNodeBounds(node: Node): NodeBounds {
  return {
    x: node.position.x,
    y: node.position.y,
    width: node.measured?.width ?? node.width ?? 200,
    height: node.measured?.height ?? node.height ?? 100,
  };
}

/**
 * 更新连线标签
 * 需求 8.3
 */
export function updateEdgeLabel(
  edgeId: string,
  label: string | undefined,
  edges: Edge[]
): Edge[] {
  return edges.map(edge => {
    if (edge.id === edgeId) {
      return {
        ...edge,
        data: {
          ...edge.data,
          label,
        },
      };
    }
    return edge;
  });
}
