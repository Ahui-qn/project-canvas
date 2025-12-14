/**
 * 画布工具函数
 */

// 网格大小常量
export const GRID_SIZE = 8;

// 缩放范围常量
export const ZOOM_MIN = 0.1; // 10%
export const ZOOM_MAX = 4.0; // 400%

/**
 * 将坐标吸附到网格
 * @param value 原始坐标值
 * @param gridSize 网格大小（默认 8px）
 * @returns 吸附后的坐标值
 */
export function snapToGrid(value: number, gridSize: number = GRID_SIZE): number {
  const result = Math.round(value / gridSize) * gridSize;
  // 处理 -0 的情况，统一返回 +0
  return result === 0 ? 0 : result;
}

/**
 * 将位置吸附到网格
 * @param position 原始位置
 * @param gridSize 网格大小（默认 8px）
 * @returns 吸附后的位置
 */
export function snapPositionToGrid(
  position: { x: number; y: number },
  gridSize: number = GRID_SIZE
): { x: number; y: number } {
  return {
    x: snapToGrid(position.x, gridSize),
    y: snapToGrid(position.y, gridSize),
  };
}

/**
 * 约束缩放值在有效范围内
 * @param zoom 原始缩放值
 * @returns 约束后的缩放值
 */
export function clampZoom(zoom: number): number {
  return Math.min(Math.max(zoom, ZOOM_MIN), ZOOM_MAX);
}

/**
 * 计算工具栏位置
 * @param nodePosition 节点位置
 * @param nodeWidth 节点宽度
 * @param toolbarWidth 工具栏宽度
 * @param offset 垂直偏移量（默认 12px）
 * @returns 工具栏位置
 */
export function calculateToolbarPosition(
  nodePosition: { x: number; y: number },
  nodeWidth: number,
  toolbarWidth: number,
  offset: number = 12
): { x: number; y: number } {
  return {
    x: nodePosition.x + (nodeWidth - toolbarWidth) / 2,
    y: nodePosition.y - offset,
  };
}
