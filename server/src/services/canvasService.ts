/**
 * 画布数据服务
 * 处理画布数据的序列化、反序列化和验证
 */

// 节点数据类型
export interface CanvasNode {
  id: string;
  type: 'image' | 'video' | 'richtext' | 'comment' | 'group';
  position: { x: number; y: number };
  data: Record<string, unknown>;
  width?: number;
  height?: number;
  zIndex?: number;
  parentId?: string;
}

// 连线数据类型
export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  type: 'bezier';
}

// 视口数据类型
export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

// 设置数据类型
export interface Settings {
  theme: 'light' | 'dark' | 'system';
}

// 画布数据类型
export interface CanvasData {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  viewport: Viewport;
}

// 持久化数据格式
export interface PersistedData {
  version: string;
  lastModified: string;
  canvas: CanvasData;
  settings: Settings;
}

// 当前数据版本
export const CURRENT_VERSION = '1.0.0';

// 默认画布数据
export const DEFAULT_CANVAS_DATA: PersistedData = {
  version: CURRENT_VERSION,
  lastModified: new Date().toISOString(),
  canvas: {
    nodes: [],
    edges: [],
    viewport: { x: 0, y: 0, zoom: 1 },
  },
  settings: {
    theme: 'system',
  },
};

/**
 * 序列化画布数据为 JSON 字符串
 * @param data 画布数据
 * @returns JSON 字符串
 */
export function serializeCanvasData(data: PersistedData): string {
  return JSON.stringify(data, null, 2);
}

/**
 * 反序列化 JSON 字符串为画布数据
 * @param json JSON 字符串
 * @returns 画布数据或 null（解析失败时）
 */
export function deserializeCanvasData(json: string): PersistedData | null {
  try {
    const parsed = JSON.parse(json);
    // 验证基本结构
    if (!isValidPersistedData(parsed)) {
      return null;
    }
    return parsed as PersistedData;
  } catch {
    return null;
  }
}

/**
 * 验证持久化数据结构是否有效
 * @param data 待验证的数据
 * @returns 是否有效
 */
export function isValidPersistedData(data: unknown): data is PersistedData {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const obj = data as Record<string, unknown>;

  // 检查必需字段
  if (typeof obj.version !== 'string') return false;
  if (typeof obj.lastModified !== 'string') return false;
  if (typeof obj.canvas !== 'object' || obj.canvas === null) return false;
  if (typeof obj.settings !== 'object' || obj.settings === null) return false;

  const canvas = obj.canvas as Record<string, unknown>;
  if (!Array.isArray(canvas.nodes)) return false;
  if (!Array.isArray(canvas.edges)) return false;
  if (typeof canvas.viewport !== 'object' || canvas.viewport === null) return false;

  const viewport = canvas.viewport as Record<string, unknown>;
  if (typeof viewport.x !== 'number') return false;
  if (typeof viewport.y !== 'number') return false;
  if (typeof viewport.zoom !== 'number') return false;

  return true;
}

/**
 * 创建新的持久化数据对象
 * @param canvas 画布数据
 * @param settings 设置
 * @returns 持久化数据对象
 */
export function createPersistedData(
  canvas: Partial<CanvasData> = {},
  settings: Partial<Settings> = {}
): PersistedData {
  return {
    version: CURRENT_VERSION,
    lastModified: new Date().toISOString(),
    canvas: {
      nodes: canvas.nodes || [],
      edges: canvas.edges || [],
      viewport: canvas.viewport || { x: 0, y: 0, zoom: 1 },
    },
    settings: {
      theme: settings.theme || 'system',
    },
  };
}

/**
 * 验证节点数据是否有效
 * @param node 节点数据
 * @returns 是否有效
 */
export function isValidNode(node: unknown): node is CanvasNode {
  if (typeof node !== 'object' || node === null) return false;
  
  const obj = node as Record<string, unknown>;
  if (typeof obj.id !== 'string') return false;
  if (!['image', 'video', 'richtext', 'comment', 'group'].includes(obj.type as string)) return false;
  if (typeof obj.position !== 'object' || obj.position === null) return false;
  
  const pos = obj.position as Record<string, unknown>;
  if (typeof pos.x !== 'number') return false;
  if (typeof pos.y !== 'number') return false;
  
  if (typeof obj.data !== 'object' || obj.data === null) return false;
  
  return true;
}

/**
 * 验证连线数据是否有效
 * @param edge 连线数据
 * @returns 是否有效
 */
export function isValidEdge(edge: unknown): edge is CanvasEdge {
  if (typeof edge !== 'object' || edge === null) return false;
  
  const obj = edge as Record<string, unknown>;
  if (typeof obj.id !== 'string') return false;
  if (typeof obj.source !== 'string') return false;
  if (typeof obj.target !== 'string') return false;
  
  return true;
}
