import { describe, it, expect, beforeEach } from 'vitest'
import * as fc from 'fast-check'
import { NodeRegistryImpl } from './NodeRegistry'
import type { NodeRegistryEntry, SerializedNode } from './types'
import type { CanvasNode, ToolbarAction } from '../types'

// 创建模拟节点组件
const MockComponent = () => null

// 创建有效的节点注册条目生成器
const validNodeEntryArb = fc.record({
  type: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
  toolbarActions: fc.array(
    fc.constantFrom<ToolbarAction>('copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete', 'crop'),
    { minLength: 0, maxLength: 8 }
  ),
}).map(({ type, toolbarActions }): NodeRegistryEntry => ({
  type,
  component: MockComponent,
  toolbarActions,
  serialize: (node: CanvasNode): SerializedNode => ({
    id: node.id,
    type: node.type,
    position: node.position,
    data: node.data as unknown as Record<string, unknown>,
    width: node.width,
    height: node.height,
    zIndex: node.zIndex,
    parentId: node.parentId,
  }),
  deserialize: (data: SerializedNode): CanvasNode => ({
    id: data.id,
    type: data.type as CanvasNode['type'],
    position: data.position,
    data: data.data as unknown as CanvasNode['data'],
    width: data.width,
    height: data.height,
    zIndex: data.zIndex,
    parentId: data.parentId,
  }),
}))

// 生成唯一类型名称的数组
const uniqueNodeEntriesArb = fc.array(validNodeEntryArb, { minLength: 1, maxLength: 10 })
  .map(entries => {
    // 确保类型名称唯一
    const seen = new Set<string>()
    return entries.filter(entry => {
      if (seen.has(entry.type)) return false
      seen.add(entry.type)
      return true
    })
  })
  .filter(entries => entries.length > 0)

describe('NodeRegistry', () => {
  let registry: NodeRegistryImpl

  beforeEach(() => {
    registry = new NodeRegistryImpl()
  })

  describe('基本功能测试', () => {
    it('应该能够注册新节点类型', () => {
      const entry: NodeRegistryEntry = {
        type: 'test-node',
        component: MockComponent,
        toolbarActions: ['copy', 'delete'],
        serialize: (node) => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data as unknown as Record<string, unknown>,
        }),
        deserialize: (data) => ({
          id: data.id,
          type: data.type as CanvasNode['type'],
          position: data.position,
          data: data.data as unknown as CanvasNode['data'],
        }),
      }

      registry.register(entry)
      expect(registry.has('test-node')).toBe(true)
      expect(registry.get('test-node')).toBe(entry)
    })

    it('应该拒绝重复注册相同类型', () => {
      const entry: NodeRegistryEntry = {
        type: 'duplicate',
        component: MockComponent,
        toolbarActions: [],
        serialize: (node) => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data as unknown as Record<string, unknown>,
        }),
        deserialize: (data) => ({
          id: data.id,
          type: data.type as CanvasNode['type'],
          position: data.position,
          data: data.data as unknown as CanvasNode['data'],
        }),
      }

      registry.register(entry)
      expect(() => registry.register(entry)).toThrow('节点类型 "duplicate" 已经注册')
    })

    it('应该返回 undefined 对于未注册的类型', () => {
      expect(registry.get('non-existent')).toBeUndefined()
    })

    it('应该正确返回所有已注册类型', () => {
      expect(registry.getAll()).toHaveLength(0)
      expect(registry.getTypes()).toHaveLength(0)
    })
  })
})

/**
 * 属性测试
 */
describe('属性测试', () => {
  /**
   * **Feature: project-canvas, Property 18: 节点注册表扩展性**
   * **Validates: Requirements 14.2, 14.3**
   * 
   * 对于任意通过 NodeRegistry.register() 注册的新节点类型，
   * 该类型应可通过 NodeRegistry.get() 获取，且渲染时应使用注册的组件。
   */
  it('Property 18: 注册的节点类型应可通过 get() 获取', () => {
    fc.assert(
      fc.property(uniqueNodeEntriesArb, (entries) => {
        const registry = new NodeRegistryImpl()
        
        // 注册所有节点类型
        for (const entry of entries) {
          registry.register(entry)
        }
        
        // 验证每个注册的类型都可以通过 get() 获取
        for (const entry of entries) {
          const retrieved = registry.get(entry.type)
          if (!retrieved) return false
          if (retrieved.type !== entry.type) return false
          if (retrieved.component !== entry.component) return false
          if (retrieved.toolbarActions !== entry.toolbarActions) return false
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  /**
   * **Feature: project-canvas, Property 18: 节点注册表扩展性（getAll 一致性）**
   * **Validates: Requirements 14.2, 14.3**
   * 
   * 注册的节点数量应与 getAll() 返回的数量一致
   */
  it('Property 18: getAll() 应返回所有已注册的节点类型', () => {
    fc.assert(
      fc.property(uniqueNodeEntriesArb, (entries) => {
        const registry = new NodeRegistryImpl()
        
        // 注册所有节点类型
        for (const entry of entries) {
          registry.register(entry)
        }
        
        // 验证 getAll() 返回正确数量
        const all = registry.getAll()
        if (all.length !== entries.length) return false
        
        // 验证 getTypes() 返回正确数量
        const types = registry.getTypes()
        if (types.length !== entries.length) return false
        
        // 验证所有类型都在 getTypes() 中
        for (const entry of entries) {
          if (!types.includes(entry.type)) return false
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  /**
   * **Feature: project-canvas, Property 18: 节点注册表扩展性（has 一致性）**
   * **Validates: Requirements 14.2, 14.3**
   * 
   * has() 方法应与 get() 方法保持一致
   */
  it('Property 18: has() 应与 get() 保持一致', () => {
    fc.assert(
      fc.property(
        uniqueNodeEntriesArb,
        fc.string({ minLength: 1, maxLength: 50 }),
        (entries, queryType) => {
          const registry = new NodeRegistryImpl()
          
          // 注册所有节点类型
          for (const entry of entries) {
            registry.register(entry)
          }
          
          // 验证 has() 和 get() 的一致性
          const hasResult = registry.has(queryType)
          const getResult = registry.get(queryType)
          
          // has() 返回 true 当且仅当 get() 返回非 undefined
          return hasResult === (getResult !== undefined)
        }
      ),
      { numRuns: 100 }
    )
  })
})
