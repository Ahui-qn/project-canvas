import type { CanvasNode, ToolbarAction } from '../types'

/**
 * 序列化后的节点数据格式
 * 用于持久化存储和网络传输
 */
export interface SerializedNode {
  id: string
  type: string
  position: { x: number; y: number }
  data: Record<string, unknown>
  width?: number
  height?: number
  zIndex?: number
  parentId?: string
}

/**
 * 节点组件 Props 接口
 */
export interface NodeComponentProps {
  id: string
  data: Record<string, unknown>
  selected: boolean
}

/**
 * 节点注册表条目
 * 定义一个节点类型的完整配置
 */
export interface NodeRegistryEntry {
  /** 节点类型标识符 */
  type: string
  /** 节点渲染组件 */
  component: React.ComponentType<NodeComponentProps>
  /** 该节点类型支持的工具栏操作 */
  toolbarActions: ToolbarAction[]
  /** 将节点序列化为可存储格式 */
  serialize: (node: CanvasNode) => SerializedNode
  /** 将存储格式反序列化为节点 */
  deserialize: (data: SerializedNode) => CanvasNode
}

/**
 * 节点注册表接口
 * 支持动态注册和获取节点类型
 */
export interface INodeRegistry {
  /** 注册新节点类型 */
  register(entry: NodeRegistryEntry): void
  /** 获取指定类型的节点配置 */
  get(type: string): NodeRegistryEntry | undefined
  /** 获取所有已注册的节点类型 */
  getAll(): NodeRegistryEntry[]
  /** 检查节点类型是否已注册 */
  has(type: string): boolean
  /** 获取所有已注册的节点类型名称 */
  getTypes(): string[]
}
