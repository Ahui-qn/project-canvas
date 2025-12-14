/**
 * 分组工具函数
 * 
 * 提供分组创建、移动、解散等功能
 * 
 * 需求: 10.1, 10.2, 10.3, 10.4, 10.5
 */

import type { Node } from '@xyflow/react';

/**
 * 生成唯一 ID
 */
export function generateGroupId(): string {
  return `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 计算节点的边界框
 * @param nodes 节点数组
 * @returns 边界框 { minX, minY, maxX, maxY, width, height }
 */
export function calculateBoundingBox(nodes: Node[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const nodeWidth = node.measured?.width ?? node.width ?? 200;
    const nodeHeight = node.measured?.height ?? node.height ?? 100;

    minX = Math.min(minX, node.position.x);
    minY = Math.min(minY, node.position.y);
    maxX = Math.max(maxX, node.position.x + nodeWidth);
    maxY = Math.max(maxY, node.position.y + nodeHeight);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * 创建分组节点
 * @param selectedNodes 选中的节点
 * @param padding 分组边距（默认 20px）
 * @returns 新的分组节点和更新后的子节点
 */
export function createGroup(
  selectedNodes: Node[],
  padding: number = 20
): { groupNode: Node; updatedNodes: Node[] } | null {
  if (selectedNodes.length < 2) {
    return null; // 至少需要 2 个节点才能创建分组
  }

  // 过滤掉已经是分组的节点和已经在分组中的节点
  const validNodes = selectedNodes.filter(
    node => node.type !== 'group' && !node.parentId
  );

  if (validNodes.length < 2) {
    return null;
  }

  // 计算边界框
  const bounds = calculateBoundingBox(validNodes);

  // 创建分组节点
  const groupId = generateGroupId();
  const groupNode: Node = {
    id: groupId,
    type: 'group',
    position: {
      x: bounds.minX - padding,
      y: bounds.minY - padding,
    },
    style: {
      width: bounds.width + padding * 2,
      height: bounds.height + padding * 2,
    },
    data: {
      label: '',
      childIds: validNodes.map(n => n.id),
    } as Record<string, unknown>,
    // 分组节点应该在子节点下方
    zIndex: -1,
  };

  // 更新子节点，设置 parentId 并调整相对位置
  const updatedNodes = validNodes.map(node => ({
    ...node,
    parentId: groupId,
    // 转换为相对于分组的位置
    position: {
      x: node.position.x - groupNode.position.x,
      y: node.position.y - groupNode.position.y,
    },
    // 确保子节点在分组内可拖拽
    extent: 'parent' as const,
  }));

  return { groupNode, updatedNodes };
}

/**
 * 解散分组
 * @param groupNode 分组节点
 * @param childNodes 子节点数组
 * @returns 更新后的子节点（恢复为独立节点）
 */
export function ungroupNodes(
  groupNode: Node,
  childNodes: Node[]
): Node[] {
  // 将子节点的相对位置转换回绝对位置
  return childNodes.map(node => ({
    ...node,
    parentId: undefined,
    extent: undefined,
    position: {
      x: node.position.x + groupNode.position.x,
      y: node.position.y + groupNode.position.y,
    },
  }));
}

/**
 * 获取分组的所有子节点
 * @param groupId 分组 ID
 * @param allNodes 所有节点
 * @returns 子节点数组
 */
export function getGroupChildren(groupId: string, allNodes: Node[]): Node[] {
  return allNodes.filter(node => node.parentId === groupId);
}

/**
 * 检查节点是否在分组中
 * @param node 节点
 * @returns 是否在分组中
 */
export function isNodeInGroup(node: Node): boolean {
  return !!node.parentId;
}

/**
 * 检查节点是否是分组节点
 * @param node 节点
 * @returns 是否是分组节点
 */
export function isGroupNode(node: Node): boolean {
  return node.type === 'group';
}

/**
 * 计算分组移动后子节点的新位置
 * 用于验证分组移动一致性（Property 11）
 * @param childNodes 子节点数组
 * @param deltaX X 方向移动距离
 * @param deltaY Y 方向移动距离
 * @returns 移动后的子节点位置数组
 */
export function calculateMovedChildPositions(
  childNodes: Node[],
  deltaX: number,
  deltaY: number
): Array<{ id: string; position: { x: number; y: number } }> {
  return childNodes.map(node => ({
    id: node.id,
    position: {
      x: node.position.x + deltaX,
      y: node.position.y + deltaY,
    },
  }));
}

/**
 * 计算节点之间的相对位置
 * 用于验证分组移动一致性（Property 11）
 * @param nodes 节点数组
 * @returns 相对位置映射 { [nodeId]: { relativeToFirst: { x, y } } }
 */
export function calculateRelativePositions(
  nodes: Node[]
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();
  
  if (nodes.length === 0) {
    return result;
  }

  // 以第一个节点为参考点
  const referenceNode = nodes[0];
  
  for (const node of nodes) {
    result.set(node.id, {
      x: node.position.x - referenceNode.position.x,
      y: node.position.y - referenceNode.position.y,
    });
  }

  return result;
}

/**
 * 验证相对位置是否保持不变
 * 用于验证分组移动一致性（Property 11）
 * @param before 移动前的相对位置
 * @param after 移动后的相对位置
 * @returns 是否保持一致
 */
export function verifyRelativePositionsUnchanged(
  before: Map<string, { x: number; y: number }>,
  after: Map<string, { x: number; y: number }>
): boolean {
  if (before.size !== after.size) {
    return false;
  }

  for (const [id, beforePos] of before) {
    const afterPos = after.get(id);
    if (!afterPos) {
      return false;
    }
    // 允许浮点数误差
    if (Math.abs(beforePos.x - afterPos.x) > 0.001 || 
        Math.abs(beforePos.y - afterPos.y) > 0.001) {
      return false;
    }
  }

  return true;
}
