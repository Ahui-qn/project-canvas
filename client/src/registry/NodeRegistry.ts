import type { INodeRegistry, NodeRegistryEntry } from './types'

/**
 * 节点注册表实现
 * 管理所有节点类型的注册和获取
 * 支持动态扩展新节点类型
 */
class NodeRegistryImpl implements INodeRegistry {
  private entries: Map<string, NodeRegistryEntry> = new Map()

  /**
   * 注册新节点类型
   * @param entry 节点注册配置
   * @throws 如果节点类型已存在则抛出错误
   */
  register(entry: NodeRegistryEntry): void {
    if (this.entries.has(entry.type)) {
      throw new Error(`节点类型 "${entry.type}" 已经注册`)
    }
    this.entries.set(entry.type, entry)
  }

  /**
   * 获取指定类型的节点配置
   * @param type 节点类型标识符
   * @returns 节点配置，如果不存在则返回 undefined
   */
  get(type: string): NodeRegistryEntry | undefined {
    return this.entries.get(type)
  }

  /**
   * 获取所有已注册的节点类型配置
   * @returns 所有节点配置数组
   */
  getAll(): NodeRegistryEntry[] {
    return Array.from(this.entries.values())
  }

  /**
   * 检查节点类型是否已注册
   * @param type 节点类型标识符
   * @returns 是否已注册
   */
  has(type: string): boolean {
    return this.entries.has(type)
  }

  /**
   * 获取所有已注册的节点类型名称
   * @returns 类型名称数组
   */
  getTypes(): string[] {
    return Array.from(this.entries.keys())
  }

  /**
   * 清空所有注册（主要用于测试）
   */
  clear(): void {
    this.entries.clear()
  }
}

// 导出单例实例
export const NodeRegistry = new NodeRegistryImpl()

// 导出类用于测试
export { NodeRegistryImpl }
