/**
 * 工具栏位置计算工具函数
 * 
 * 需求: 3.5, 4.5, 5.5, 6.1
 */

/**
 * 节点边界信息
 */
export interface NodeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 工具栏位置
 */
export interface ToolbarPosition {
  x: number;
  y: number;
}

/**
 * 工具栏距离节点顶部的偏移量（像素）
 */
export const TOOLBAR_OFFSET_Y = 12;

/**
 * 计算工具栏位置
 * 
 * 工具栏定位规则：
 * - y 坐标：节点顶部 y 坐标减去 12 像素
 * - x 坐标：使工具栏水平居中于节点
 * 
 * @param nodeBounds 节点边界信息
 * @returns 工具栏位置（画布坐标）
 * 
 * Property 5: 工具栏位置计算
 * 验证: 需求 3.5, 4.5, 5.5, 6.1
 */
export function calculateToolbarPosition(nodeBounds: NodeBounds): ToolbarPosition {
  // x 坐标：节点中心 x 坐标（水平居中）
  const x = nodeBounds.x + nodeBounds.width / 2;
  
  // y 坐标：节点顶部 y 坐标减去偏移量
  const y = nodeBounds.y - TOOLBAR_OFFSET_Y;
  
  return { x, y };
}

/**
 * 根据节点类型获取工具栏操作列表
 * 
 * @param nodeType 节点类型
 * @param registeredActions 注册表中该类型的操作列表
 * @returns 最终的操作列表
 * 
 * Property 6: 节点类型工具栏按钮
 * 验证: 需求 6.4
 */
export function getToolbarActionsForNodeType(
  nodeType: string,
  registeredActions: string[]
): string[] {
  // 直接返回注册表中的操作列表
  // 图片节点的 crop 操作已在注册时配置
  return registeredActions;
}


/**
 * 通用工具栏操作列表（所有节点类型共享）
 */
export const COMMON_TOOLBAR_ACTIONS: string[] = [
  'copy',
  'enlarge',
  'download',
  'comment',
  'bringToFront',
  'sendToBack',
  'delete',
];

/**
 * 图片节点额外的工具栏操作
 */
export const IMAGE_EXTRA_ACTIONS: string[] = ['crop'];

/**
 * 验证节点类型是否应该包含裁剪按钮
 * 
 * @param nodeType 节点类型
 * @returns 是否应该包含裁剪按钮
 */
export function shouldHaveCropAction(nodeType: string): boolean {
  return nodeType === 'image';
}

/**
 * 验证工具栏按钮是否符合节点类型要求
 * 
 * Property 6: 节点类型工具栏按钮
 * 验证: 需求 6.4
 * 
 * @param nodeType 节点类型
 * @param actions 工具栏操作列表
 * @returns 是否符合要求
 */
export function validateToolbarActions(
  nodeType: string,
  actions: string[]
): { valid: boolean; reason?: string } {
  // 检查图片节点是否包含裁剪按钮
  if (nodeType === 'image') {
    if (!actions.includes('crop')) {
      return { valid: false, reason: '图片节点应包含裁剪按钮' };
    }
  }
  
  // 检查非图片节点是否不包含裁剪按钮
  if (nodeType !== 'image') {
    if (actions.includes('crop')) {
      return { valid: false, reason: '非图片节点不应包含裁剪按钮' };
    }
  }
  
  return { valid: true };
}
