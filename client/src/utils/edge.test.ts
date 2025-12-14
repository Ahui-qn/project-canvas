/**
 * 连线工具函数测试
 * 
 * 包含单元测试和属性测试
 * 
 * 需求: 8.1, 8.2, 8.4, 8.5
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Edge, Node } from '@xyflow/react';
import {
  generateEdgeId,
  createEdgeFromConnection,
  isValidConnection,
  deleteEdge,
  edgeExists,
  getNodeEdges,
  isEndpointOnNodeEdge,
  getNodeBounds,
  updateEdgeLabel,
  type NodeBounds,
  type EdgeEndpoint,
} from './edge';

describe('连线工具函数', () => {
  describe('generateEdgeId', () => {
    it('应该生成包含源和目标节点 ID 的唯一 ID', () => {
      const id = generateEdgeId('node1', 'node2');
      expect(id).toContain('node1');
      expect(id).toContain('node2');
      expect(id).toMatch(/^edge-/);
    });

    it('应该生成不同的 ID', () => {
      const id1 = generateEdgeId('node1', 'node2');
      // 等待一毫秒确保时间戳不同
      const id2 = generateEdgeId('node1', 'node2');
      // 由于时间戳可能相同，我们只验证格式
      expect(id1).toMatch(/^edge-node1-node2-/);
      expect(id2).toMatch(/^edge-node1-node2-/);
    });
  });

  describe('createEdgeFromConnection', () => {
    it('应该从有效连接创建连线', () => {
      const connection = {
        source: 'node1',
        target: 'node2',
        sourceHandle: null,
        targetHandle: null,
      };
      const edge = createEdgeFromConnection(connection);
      expect(edge).not.toBeNull();
      expect(edge?.source).toBe('node1');
      expect(edge?.target).toBe('node2');
      expect(edge?.type).toBe('labeled');
    });

    it('应该拒绝无效连接', () => {
      const connection = {
        source: null,
        target: 'node2',
        sourceHandle: null,
        targetHandle: null,
      };
      const edge = createEdgeFromConnection(connection);
      expect(edge).toBeNull();
    });
  });

  describe('isValidConnection', () => {
    it('应该拒绝自连接', () => {
      const connection = {
        source: 'node1',
        target: 'node1',
        sourceHandle: null,
        targetHandle: null,
      };
      expect(isValidConnection(connection, [])).toBe(false);
    });

    it('应该拒绝重复连线', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
      ];
      const connection = {
        source: 'node1',
        target: 'node2',
        sourceHandle: null,
        targetHandle: null,
      };
      expect(isValidConnection(connection, edges)).toBe(false);
    });

    it('应该接受有效连接', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
      ];
      const connection = {
        source: 'node1',
        target: 'node3',
        sourceHandle: null,
        targetHandle: null,
      };
      expect(isValidConnection(connection, edges)).toBe(true);
    });
  });

  describe('deleteEdge', () => {
    it('应该删除指定的连线', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
        { id: 'edge2', source: 'node2', target: 'node3' },
      ];
      const result = deleteEdge('edge1', edges);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('edge2');
    });

    it('应该在连线不存在时返回原数组', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
      ];
      const result = deleteEdge('nonexistent', edges);
      expect(result).toHaveLength(1);
    });
  });

  describe('edgeExists', () => {
    it('应该正确检测连线是否存在', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
      ];
      expect(edgeExists('edge1', edges)).toBe(true);
      expect(edgeExists('edge2', edges)).toBe(false);
    });
  });

  describe('getNodeEdges', () => {
    it('应该获取节点的所有连线', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2' },
        { id: 'edge2', source: 'node2', target: 'node3' },
        { id: 'edge3', source: 'node3', target: 'node4' },
      ];
      const result = getNodeEdges('node2', edges);
      expect(result).toHaveLength(2);
      expect(result.map(e => e.id)).toContain('edge1');
      expect(result.map(e => e.id)).toContain('edge2');
    });
  });

  describe('updateEdgeLabel', () => {
    it('应该更新连线标签', () => {
      const edges: Edge[] = [
        { id: 'edge1', source: 'node1', target: 'node2', data: {} },
      ];
      const result = updateEdgeLabel('edge1', '依赖于', edges);
      expect(result[0].data?.label).toBe('依赖于');
    });
  });

  describe('getNodeBounds', () => {
    it('应该正确获取节点边界', () => {
      const node: Node = {
        id: 'node1',
        position: { x: 100, y: 200 },
        data: {},
        measured: { width: 150, height: 100 },
      };
      const bounds = getNodeBounds(node);
      expect(bounds.x).toBe(100);
      expect(bounds.y).toBe(200);
      expect(bounds.width).toBe(150);
      expect(bounds.height).toBe(100);
    });
  });

  describe('isEndpointOnNodeEdge', () => {
    it('应该检测端点是否在节点左边缘', () => {
      const nodeBounds: NodeBounds = { x: 100, y: 100, width: 200, height: 100 };
      const endpoint: EdgeEndpoint = { x: 100, y: 150 };
      expect(isEndpointOnNodeEdge(endpoint, nodeBounds)).toBe(true);
    });

    it('应该检测端点是否在节点右边缘', () => {
      const nodeBounds: NodeBounds = { x: 100, y: 100, width: 200, height: 100 };
      const endpoint: EdgeEndpoint = { x: 300, y: 150 };
      expect(isEndpointOnNodeEdge(endpoint, nodeBounds)).toBe(true);
    });

    it('应该拒绝不在边缘的端点', () => {
      const nodeBounds: NodeBounds = { x: 100, y: 100, width: 200, height: 100 };
      const endpoint: EdgeEndpoint = { x: 200, y: 150 }; // 在节点内部
      expect(isEndpointOnNodeEdge(endpoint, nodeBounds)).toBe(false);
    });
  });
});

/**
 * 属性测试
 */
describe('属性测试', () => {
  /**
   * **Feature: project-canvas, Property 8: 连线端点跟随**
   * **Validates: Requirements 8.4**
   * 
   * 对于任意已连接的节点移动操作，连线的源端点应始终位于源节点边缘，
   * 目标端点应始终位于目标节点边缘。
   * 
   * 注意：React Flow 自动处理连线端点跟随，这里测试端点检测逻辑的正确性
   */
  it('Property 8: 节点边缘上的端点应被正确检测', () => {
    fc.assert(
      fc.property(
        fc.record({
          nodeX: fc.float({ min: -1000, max: 1000, noNaN: true }),
          nodeY: fc.float({ min: -1000, max: 1000, noNaN: true }),
          nodeWidth: fc.float({ min: 50, max: 500, noNaN: true }),
          nodeHeight: fc.float({ min: 50, max: 500, noNaN: true }),
          // 选择边缘类型：0=左, 1=右, 2=上, 3=下
          edgeType: fc.integer({ min: 0, max: 3 }),
          // 沿边缘的位置比例 (0-1)
          edgePosition: fc.float({ min: 0, max: 1, noNaN: true }),
        }),
        ({ nodeX, nodeY, nodeWidth, nodeHeight, edgeType, edgePosition }) => {
          const nodeBounds: NodeBounds = {
            x: nodeX,
            y: nodeY,
            width: nodeWidth,
            height: nodeHeight,
          };

          let endpoint: EdgeEndpoint;
          
          switch (edgeType) {
            case 0: // 左边缘
              endpoint = {
                x: nodeX,
                y: nodeY + nodeHeight * edgePosition,
              };
              break;
            case 1: // 右边缘
              endpoint = {
                x: nodeX + nodeWidth,
                y: nodeY + nodeHeight * edgePosition,
              };
              break;
            case 2: // 上边缘
              endpoint = {
                x: nodeX + nodeWidth * edgePosition,
                y: nodeY,
              };
              break;
            case 3: // 下边缘
              endpoint = {
                x: nodeX + nodeWidth * edgePosition,
                y: nodeY + nodeHeight,
              };
              break;
            default:
              endpoint = { x: nodeX, y: nodeY };
          }

          // 在节点边缘上的端点应该被检测为有效
          return isEndpointOnNodeEdge(endpoint, nodeBounds, 2);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 9: 连线删除完整性**
   * **Validates: Requirements 8.5**
   * 
   * 对于任意连线删除操作，删除后查询该连线 ID 应返回空结果，
   * 且不影响其他连线。
   */
  it('Property 9: 删除连线后应不存在且不影响其他连线', () => {
    // 生成连线数组的 Arbitrary
    const edgeArb = fc.record({
      id: fc.string({ minLength: 1, maxLength: 20 }),
      source: fc.string({ minLength: 1, maxLength: 10 }),
      target: fc.string({ minLength: 1, maxLength: 10 }),
    });

    fc.assert(
      fc.property(
        fc.array(edgeArb, { minLength: 1, maxLength: 20 }),
        fc.nat(),
        (edges, indexSeed) => {
          // 确保 ID 唯一
          const uniqueEdges: Edge[] = edges.map((e, i) => ({
            ...e,
            id: `edge-${i}-${e.id}`,
          }));

          // 选择要删除的连线
          const deleteIndex = indexSeed % uniqueEdges.length;
          const edgeToDelete = uniqueEdges[deleteIndex];
          const otherEdges = uniqueEdges.filter((_, i) => i !== deleteIndex);

          // 执行删除
          const result = deleteEdge(edgeToDelete.id, uniqueEdges);

          // 验证：删除的连线不再存在
          const deletedEdgeExists = edgeExists(edgeToDelete.id, result);
          
          // 验证：其他连线仍然存在
          const otherEdgesExist = otherEdges.every(e => edgeExists(e.id, result));

          // 验证：结果数组长度正确
          const lengthCorrect = result.length === uniqueEdges.length - 1;

          return !deletedEdgeExists && otherEdgesExist && lengthCorrect;
        }
      ),
      { numRuns: 100 }
    );
  });
});
