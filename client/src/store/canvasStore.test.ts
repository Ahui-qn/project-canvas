/**
 * 画布状态管理 Store 属性测试
 * 
 * 测试撤销/重做功能的正确性
 * 
 * **Feature: project-canvas, Property 13: 撤销重做往返**
 * **Feature: project-canvas, Property 14: 历史记录完整性**
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { useCanvasStore } from './canvasStore';
import type { Node, Edge } from '@xyflow/react';

// 重置 store 状态
function resetStore() {
  const store = useCanvasStore.getState();
  store.setNodes([]);
  store.setEdges([]);
  // 清空历史记录
  useCanvasStore.temporal.getState().clear();
}

// 生成随机节点
const nodeArbitrary = fc.record({
  id: fc.uuid(),
  type: fc.constantFrom('image', 'video', 'richtext', 'comment'),
  position: fc.record({
    x: fc.integer({ min: -1000, max: 1000 }),
    y: fc.integer({ min: -1000, max: 1000 }),
  }),
  data: fc.record({
    content: fc.string({ minLength: 0, maxLength: 100 }),
  }),
}) as fc.Arbitrary<Node>;

// 生成随机连线（需要有效的源和目标节点 ID）
function edgeArbitrary(nodeIds: string[]): fc.Arbitrary<Edge> {
  if (nodeIds.length < 2) {
    // 如果节点不足，返回一个空的 arbitrary
    return fc.constant({
      id: 'edge-placeholder',
      source: 'node-1',
      target: 'node-2',
    } as Edge);
  }
  
  return fc.record({
    id: fc.uuid(),
    source: fc.constantFrom(...nodeIds),
    target: fc.constantFrom(...nodeIds),
  }).filter(edge => edge.source !== edge.target) as fc.Arbitrary<Edge>;
}

describe('Canvas Store - 撤销/重做属性测试', () => {
  beforeEach(() => {
    resetStore();
  });

  /**
   * **Feature: project-canvas, Property 13: 撤销重做往返**
   * **Validates: Requirements 11.1, 11.2**
   * 
   * 对于任意可撤销操作，执行撤销后再执行重做，画布状态应与操作前完全一致。
   */
  describe('Property 13: 撤销重做往返', () => {
    it('添加节点后撤销再重做，状态应恢复', () => {
      fc.assert(
        fc.property(nodeArbitrary, (node) => {
          resetStore();
          const store = useCanvasStore.getState();
          const temporal = useCanvasStore.temporal.getState();
          
          // 初始状态
          const initialNodes = [...store.nodes];
          
          // 添加节点
          store.addNode(node);
          const afterAddNodes = [...useCanvasStore.getState().nodes];
          
          // 验证节点已添加
          expect(afterAddNodes.length).toBe(initialNodes.length + 1);
          expect(afterAddNodes.find(n => n.id === node.id)).toBeDefined();
          
          // 撤销
          temporal.undo();
          const afterUndoNodes = [...useCanvasStore.getState().nodes];
          
          // 验证撤销后状态恢复
          expect(afterUndoNodes.length).toBe(initialNodes.length);
          expect(afterUndoNodes.find(n => n.id === node.id)).toBeUndefined();
          
          // 重做
          temporal.redo();
          const afterRedoNodes = [...useCanvasStore.getState().nodes];
          
          // 验证重做后状态与添加后一致
          expect(afterRedoNodes.length).toBe(afterAddNodes.length);
          expect(afterRedoNodes.find(n => n.id === node.id)).toBeDefined();
        }),
        { numRuns: 100 }
      );
    });

    it('删除节点后撤销再重做，状态应恢复', () => {
      fc.assert(
        fc.property(nodeArbitrary, (node) => {
          resetStore();
          const store = useCanvasStore.getState();
          const temporal = useCanvasStore.temporal.getState();
          
          // 先添加节点
          store.addNode(node);
          temporal.clear(); // 清空历史，从这里开始记录
          
          const beforeDeleteNodes = [...useCanvasStore.getState().nodes];
          
          // 删除节点
          store.deleteNode(node.id);
          const afterDeleteNodes = [...useCanvasStore.getState().nodes];
          
          // 验证节点已删除
          expect(afterDeleteNodes.length).toBe(beforeDeleteNodes.length - 1);
          expect(afterDeleteNodes.find(n => n.id === node.id)).toBeUndefined();
          
          // 撤销
          temporal.undo();
          const afterUndoNodes = [...useCanvasStore.getState().nodes];
          
          // 验证撤销后节点恢复
          expect(afterUndoNodes.length).toBe(beforeDeleteNodes.length);
          expect(afterUndoNodes.find(n => n.id === node.id)).toBeDefined();
          
          // 重做
          temporal.redo();
          const afterRedoNodes = [...useCanvasStore.getState().nodes];
          
          // 验证重做后节点再次被删除
          expect(afterRedoNodes.length).toBe(afterDeleteNodes.length);
          expect(afterRedoNodes.find(n => n.id === node.id)).toBeUndefined();
        }),
        { numRuns: 100 }
      );
    });

    it('更新节点数据后撤销再重做，状态应恢复', () => {
      fc.assert(
        fc.property(
          nodeArbitrary,
          fc.string({ minLength: 1, maxLength: 50 }),
          (node, newContent) => {
            resetStore();
            const store = useCanvasStore.getState();
            const temporal = useCanvasStore.temporal.getState();
            
            // 先添加节点
            store.addNode(node);
            temporal.clear();
            
            const originalData = { ...useCanvasStore.getState().nodes.find(n => n.id === node.id)?.data };
            
            // 更新节点数据
            store.updateNode(node.id, { content: newContent });
            const afterUpdateData = { ...useCanvasStore.getState().nodes.find(n => n.id === node.id)?.data };
            
            // 验证数据已更新
            expect(afterUpdateData.content).toBe(newContent);
            
            // 撤销
            temporal.undo();
            const afterUndoData = { ...useCanvasStore.getState().nodes.find(n => n.id === node.id)?.data };
            
            // 验证撤销后数据恢复
            expect(afterUndoData.content).toBe(originalData.content);
            
            // 重做
            temporal.redo();
            const afterRedoData = { ...useCanvasStore.getState().nodes.find(n => n.id === node.id)?.data };
            
            // 验证重做后数据与更新后一致
            expect(afterRedoData.content).toBe(newContent);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});


  /**
   * **Feature: project-canvas, Property 14: 历史记录完整性**
   * **Validates: Requirements 11.3**
   * 
   * 对于任意节点增删、位置移动、连线变更或文本修改操作，该操作应被记录到历史栈中。
   */
  describe('Property 14: 历史记录完整性', () => {
    it('节点增加操作应被记录到历史栈', () => {
      fc.assert(
        fc.property(nodeArbitrary, (node) => {
          resetStore();
          const store = useCanvasStore.getState();
          const temporal = useCanvasStore.temporal.getState();
          
          // 初始历史栈应为空
          expect(temporal.pastStates.length).toBe(0);
          
          // 添加节点
          store.addNode(node);
          
          // 验证操作被记录到历史栈
          const newTemporal = useCanvasStore.temporal.getState();
          expect(newTemporal.pastStates.length).toBe(1);
        }),
        { numRuns: 100 }
      );
    });

    it('节点删除操作应被记录到历史栈', () => {
      fc.assert(
        fc.property(nodeArbitrary, (node) => {
          resetStore();
          const store = useCanvasStore.getState();
          const temporal = useCanvasStore.temporal.getState();
          
          // 先添加节点
          store.addNode(node);
          temporal.clear(); // 清空历史
          
          // 删除节点
          store.deleteNode(node.id);
          
          // 验证删除操作被记录
          const newTemporal = useCanvasStore.temporal.getState();
          expect(newTemporal.pastStates.length).toBe(1);
        }),
        { numRuns: 100 }
      );
    });

    it('节点位置移动操作应被记录到历史栈', () => {
      fc.assert(
        fc.property(
          nodeArbitrary,
          fc.integer({ min: -1000, max: 1000 }),
          fc.integer({ min: -1000, max: 1000 }),
          (node, newX, newY) => {
            resetStore();
            const store = useCanvasStore.getState();
            const temporal = useCanvasStore.temporal.getState();
            
            // 先添加节点
            store.addNode(node);
            temporal.clear();
            
            // 移动节点（通过 setNodes 更新位置）
            store.setNodes((nodes) => 
              nodes.map(n => 
                n.id === node.id 
                  ? { ...n, position: { x: newX, y: newY } }
                  : n
              )
            );
            
            // 验证位置移动被记录
            const newTemporal = useCanvasStore.temporal.getState();
            expect(newTemporal.pastStates.length).toBe(1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('连线变更操作应被记录到历史栈', () => {
      fc.assert(
        fc.property(
          fc.array(nodeArbitrary, { minLength: 2, maxLength: 5 }),
          (nodes) => {
            resetStore();
            const store = useCanvasStore.getState();
            const temporal = useCanvasStore.temporal.getState();
            
            // 添加多个节点
            nodes.forEach(node => store.addNode(node));
            temporal.clear();
            
            const nodeIds = nodes.map(n => n.id);
            
            // 添加连线
            const edge: Edge = {
              id: `edge-${Date.now()}`,
              source: nodeIds[0],
              target: nodeIds[1],
            };
            store.addEdge(edge);
            
            // 验证连线添加被记录
            const afterAddTemporal = useCanvasStore.temporal.getState();
            expect(afterAddTemporal.pastStates.length).toBe(1);
            
            // 删除连线
            store.deleteEdge(edge.id);
            
            // 验证连线删除也被记录
            const afterDeleteTemporal = useCanvasStore.temporal.getState();
            expect(afterDeleteTemporal.pastStates.length).toBe(2);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('文本修改操作应被记录到历史栈', () => {
      fc.assert(
        fc.property(
          nodeArbitrary,
          fc.string({ minLength: 1, maxLength: 100 }),
          (node, newContent) => {
            resetStore();
            const store = useCanvasStore.getState();
            const temporal = useCanvasStore.temporal.getState();
            
            // 先添加节点
            store.addNode(node);
            temporal.clear();
            
            // 修改文本内容
            store.updateNode(node.id, { content: newContent });
            
            // 验证文本修改被记录
            const newTemporal = useCanvasStore.temporal.getState();
            expect(newTemporal.pastStates.length).toBe(1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('历史记录上限应为 100 条', () => {
      resetStore();
      const store = useCanvasStore.getState();
      
      // 执行超过 100 次操作
      for (let i = 0; i < 120; i++) {
        store.addNode({
          id: `node-${i}`,
          type: 'richtext',
          position: { x: i * 10, y: i * 10 },
          data: { content: `Node ${i}` },
        });
      }
      
      // 验证历史记录不超过 100 条
      const temporal = useCanvasStore.temporal.getState();
      expect(temporal.pastStates.length).toBeLessThanOrEqual(100);
    });
  });
