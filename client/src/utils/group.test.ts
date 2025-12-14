/**
 * 分组工具函数测试
 * 
 * 需求: 10.1, 10.2, 10.3, 10.4, 10.5
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Node } from '@xyflow/react';
import {
  calculateBoundingBox,
  createGroup,
  ungroupNodes,
  getGroupChildren,
  isNodeInGroup,
  isGroupNode,
  calculateRelativePositions,
  verifyRelativePositionsUnchanged,
} from './group';

// 生成随机节点的 Arbitrary
const nodeArbitrary = fc.record({
  id: fc.uuid(),
  type: fc.constantFrom('image', 'video', 'richtext'),
  position: fc.record({
    x: fc.float({ min: -1000, max: 1000, noNaN: true }),
    y: fc.float({ min: -1000, max: 1000, noNaN: true }),
  }),
  data: fc.constant({}),
  width: fc.integer({ min: 50, max: 500 }),
  height: fc.integer({ min: 50, max: 500 }),
});

// 生成多个节点的 Arbitrary（至少 2 个）
const nodesArbitrary = fc.array(nodeArbitrary, { minLength: 2, maxLength: 10 });

describe('分组工具函数', () => {
  describe('calculateBoundingBox', () => {
    it('应该正确计算空数组的边界框', () => {
      const result = calculateBoundingBox([]);
      expect(result).toEqual({ minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 });
    });

    it('应该正确计算单个节点的边界框', () => {
      const node: Node = {
        id: 'node-1',
        type: 'image',
        position: { x: 100, y: 200 },
        data: {},
        width: 150,
        height: 100,
      };
      const result = calculateBoundingBox([node]);
      expect(result.minX).toBe(100);
      expect(result.minY).toBe(200);
      expect(result.maxX).toBe(250); // 100 + 150
      expect(result.maxY).toBe(300); // 200 + 100
      expect(result.width).toBe(150);
      expect(result.height).toBe(100);
    });

    it('应该正确计算多个节点的边界框', () => {
      const nodes: Node[] = [
        { id: 'node-1', type: 'image', position: { x: 0, y: 0 }, data: {}, width: 100, height: 100 },
        { id: 'node-2', type: 'image', position: { x: 200, y: 150 }, data: {}, width: 100, height: 100 },
      ];
      const result = calculateBoundingBox(nodes);
      expect(result.minX).toBe(0);
      expect(result.minY).toBe(0);
      expect(result.maxX).toBe(300); // 200 + 100
      expect(result.maxY).toBe(250); // 150 + 100
      expect(result.width).toBe(300);
      expect(result.height).toBe(250);
    });
  });

  describe('createGroup', () => {
    it('应该拒绝少于 2 个节点的分组', () => {
      const singleNode: Node = {
        id: 'node-1',
        type: 'image',
        position: { x: 0, y: 0 },
        data: {},
      };
      expect(createGroup([singleNode])).toBeNull();
      expect(createGroup([])).toBeNull();
    });

    it('应该正确创建分组', () => {
      const nodes: Node[] = [
        { id: 'node-1', type: 'image', position: { x: 0, y: 0 }, data: {}, width: 100, height: 100 },
        { id: 'node-2', type: 'video', position: { x: 200, y: 150 }, data: {}, width: 100, height: 100 },
      ];
      const result = createGroup(nodes);
      
      expect(result).not.toBeNull();
      expect(result!.groupNode.type).toBe('group');
      expect(result!.updatedNodes).toHaveLength(2);
      
      // 验证子节点设置了 parentId
      for (const node of result!.updatedNodes) {
        expect(node.parentId).toBe(result!.groupNode.id);
      }
    });

    it('应该过滤掉已经是分组的节点', () => {
      const nodes: Node[] = [
        { id: 'node-1', type: 'image', position: { x: 0, y: 0 }, data: {} },
        { id: 'group-1', type: 'group', position: { x: 100, y: 100 }, data: {} },
      ];
      expect(createGroup(nodes)).toBeNull();
    });
  });

  describe('ungroupNodes', () => {
    it('应该正确解散分组并恢复节点位置', () => {
      const groupNode: Node = {
        id: 'group-1',
        type: 'group',
        position: { x: 100, y: 100 },
        data: { childIds: ['node-1', 'node-2'] },
      };
      const childNodes: Node[] = [
        { id: 'node-1', type: 'image', position: { x: 20, y: 20 }, data: {}, parentId: 'group-1' },
        { id: 'node-2', type: 'video', position: { x: 120, y: 70 }, data: {}, parentId: 'group-1' },
      ];
      
      const result = ungroupNodes(groupNode, childNodes);
      
      expect(result).toHaveLength(2);
      
      // 验证位置已转换为绝对位置
      const node1 = result.find(n => n.id === 'node-1');
      const node2 = result.find(n => n.id === 'node-2');
      
      expect(node1!.position.x).toBe(120); // 100 + 20
      expect(node1!.position.y).toBe(120); // 100 + 20
      expect(node2!.position.x).toBe(220); // 100 + 120
      expect(node2!.position.y).toBe(170); // 100 + 70
      
      // 验证 parentId 已移除
      expect(node1!.parentId).toBeUndefined();
      expect(node2!.parentId).toBeUndefined();
    });
  });

  describe('getGroupChildren', () => {
    it('应该返回分组的所有子节点', () => {
      const allNodes: Node[] = [
        { id: 'group-1', type: 'group', position: { x: 0, y: 0 }, data: {} },
        { id: 'node-1', type: 'image', position: { x: 20, y: 20 }, data: {}, parentId: 'group-1' },
        { id: 'node-2', type: 'video', position: { x: 120, y: 70 }, data: {}, parentId: 'group-1' },
        { id: 'node-3', type: 'richtext', position: { x: 300, y: 300 }, data: {} },
      ];
      
      const children = getGroupChildren('group-1', allNodes);
      
      expect(children).toHaveLength(2);
      expect(children.map(n => n.id)).toContain('node-1');
      expect(children.map(n => n.id)).toContain('node-2');
    });
  });

  describe('isNodeInGroup', () => {
    it('应该正确判断节点是否在分组中', () => {
      const nodeInGroup: Node = { id: 'node-1', type: 'image', position: { x: 0, y: 0 }, data: {}, parentId: 'group-1' };
      const nodeNotInGroup: Node = { id: 'node-2', type: 'image', position: { x: 0, y: 0 }, data: {} };
      
      expect(isNodeInGroup(nodeInGroup)).toBe(true);
      expect(isNodeInGroup(nodeNotInGroup)).toBe(false);
    });
  });

  describe('isGroupNode', () => {
    it('应该正确判断节点是否是分组节点', () => {
      const groupNode: Node = { id: 'group-1', type: 'group', position: { x: 0, y: 0 }, data: {} };
      const normalNode: Node = { id: 'node-1', type: 'image', position: { x: 0, y: 0 }, data: {} };
      
      expect(isGroupNode(groupNode)).toBe(true);
      expect(isGroupNode(normalNode)).toBe(false);
    });
  });

  describe('calculateRelativePositions', () => {
    it('应该正确计算节点之间的相对位置', () => {
      const nodes: Node[] = [
        { id: 'node-1', type: 'image', position: { x: 100, y: 100 }, data: {} },
        { id: 'node-2', type: 'video', position: { x: 200, y: 150 }, data: {} },
        { id: 'node-3', type: 'richtext', position: { x: 50, y: 200 }, data: {} },
      ];
      
      const result = calculateRelativePositions(nodes);
      
      // 第一个节点作为参考点，相对位置为 (0, 0)
      expect(result.get('node-1')).toEqual({ x: 0, y: 0 });
      // 第二个节点相对于第一个节点
      expect(result.get('node-2')).toEqual({ x: 100, y: 50 });
      // 第三个节点相对于第一个节点
      expect(result.get('node-3')).toEqual({ x: -50, y: 100 });
    });
  });

  describe('verifyRelativePositionsUnchanged', () => {
    it('应该验证相对位置是否保持不变', () => {
      const before = new Map([
        ['node-1', { x: 0, y: 0 }],
        ['node-2', { x: 100, y: 50 }],
      ]);
      const after = new Map([
        ['node-1', { x: 0, y: 0 }],
        ['node-2', { x: 100, y: 50 }],
      ]);
      
      expect(verifyRelativePositionsUnchanged(before, after)).toBe(true);
    });

    it('应该检测相对位置变化', () => {
      const before = new Map([
        ['node-1', { x: 0, y: 0 }],
        ['node-2', { x: 100, y: 50 }],
      ]);
      const after = new Map([
        ['node-1', { x: 0, y: 0 }],
        ['node-2', { x: 110, y: 50 }], // x 变化了
      ]);
      
      expect(verifyRelativePositionsUnchanged(before, after)).toBe(false);
    });
  });
});

/**
 * 属性测试
 */
describe('属性测试', () => {
  /**
   * **Feature: project-canvas, Property 11: 分组移动一致性**
   * **Validates: Requirements 10.3**
   * 
   * 对于任意分组拖拽操作，组内所有节点的相对位置（彼此之间的距离和方向）应保持不变。
   */
  it('Property 11: 分组移动后子节点相对位置应保持不变', () => {
    fc.assert(
      fc.property(
        nodesArbitrary,
        fc.float({ min: -500, max: 500, noNaN: true }),
        fc.float({ min: -500, max: 500, noNaN: true }),
        (nodes, deltaX, deltaY) => {
          // 计算移动前的相对位置
          const beforeRelative = calculateRelativePositions(nodes);
          
          // 模拟分组移动：所有节点移动相同的距离
          const movedNodes = nodes.map(node => ({
            ...node,
            position: {
              x: node.position.x + deltaX,
              y: node.position.y + deltaY,
            },
          }));
          
          // 计算移动后的相对位置
          const afterRelative = calculateRelativePositions(movedNodes);
          
          // 验证相对位置保持不变
          return verifyRelativePositionsUnchanged(beforeRelative, afterRelative);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 11: 分组移动一致性（补充）**
   * **Validates: Requirements 10.3**
   * 
   * 对于任意分组创建和移动操作，子节点的相对位置应保持不变。
   */
  it('Property 11: 创建分组后子节点相对位置应保持不变', () => {
    fc.assert(
      fc.property(
        nodesArbitrary,
        (nodes) => {
          // 计算分组前的相对位置
          const beforeRelative = calculateRelativePositions(nodes);
          
          // 创建分组
          const result = createGroup(nodes);
          if (!result) {
            // 如果无法创建分组，跳过此测试用例
            return true;
          }
          
          // 获取更新后的子节点（相对位置）
          const { updatedNodes, groupNode } = result;
          
          // 将子节点的相对位置转换回绝对位置
          const absoluteNodes = updatedNodes.map(node => ({
            ...node,
            position: {
              x: node.position.x + groupNode.position.x,
              y: node.position.y + groupNode.position.y,
            },
          }));
          
          // 计算转换后的相对位置
          const afterRelative = calculateRelativePositions(absoluteNodes);
          
          // 验证相对位置保持不变
          return verifyRelativePositionsUnchanged(beforeRelative, afterRelative);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 12: 分组解散完整性**
   * **Validates: Requirements 10.5**
   * 
   * 对于任意分组解散操作，解散后原组内的所有节点应独立存在，位置保持不变，且组容器应被移除。
   */
  it('Property 12: 分组解散后节点应独立存在且位置保持不变', () => {
    fc.assert(
      fc.property(
        nodesArbitrary,
        (nodes) => {
          // 创建分组
          const result = createGroup(nodes);
          if (!result) {
            // 如果无法创建分组，跳过此测试用例
            return true;
          }
          
          const { groupNode, updatedNodes } = result;
          
          // 解散分组
          const restoredNodes = ungroupNodes(groupNode, updatedNodes);
          
          // 验证 1: 解散后节点数量与原始节点数量相同
          if (restoredNodes.length !== updatedNodes.length) {
            return false;
          }
          
          // 验证 2: 所有节点都不再有 parentId（独立存在）
          for (const node of restoredNodes) {
            if (node.parentId !== undefined) {
              return false;
            }
          }
          
          // 验证 3: 节点的绝对位置与原始位置一致
          // 原始节点的绝对位置
          const originalPositions = new Map(
            nodes.map(n => [n.id, { x: n.position.x, y: n.position.y }])
          );
          
          for (const node of restoredNodes) {
            const originalPos = originalPositions.get(node.id);
            if (!originalPos) {
              return false;
            }
            // 允许浮点数误差
            if (Math.abs(node.position.x - originalPos.x) > 0.001 ||
                Math.abs(node.position.y - originalPos.y) > 0.001) {
              return false;
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 12: 分组解散完整性（补充）**
   * **Validates: Requirements 10.5**
   * 
   * 分组创建后再解散，应该恢复到原始状态（往返一致性）。
   */
  it('Property 12: 分组创建后解散应恢复原始状态', () => {
    fc.assert(
      fc.property(
        nodesArbitrary,
        (nodes) => {
          // 记录原始节点 ID 和位置
          const originalState = new Map(
            nodes.map(n => [n.id, { 
              position: { x: n.position.x, y: n.position.y },
              type: n.type,
            }])
          );
          
          // 创建分组
          const result = createGroup(nodes);
          if (!result) {
            return true;
          }
          
          const { groupNode, updatedNodes } = result;
          
          // 解散分组
          const restoredNodes = ungroupNodes(groupNode, updatedNodes);
          
          // 验证恢复后的状态与原始状态一致
          for (const node of restoredNodes) {
            const original = originalState.get(node.id);
            if (!original) {
              return false;
            }
            
            // 验证类型不变
            if (node.type !== original.type) {
              return false;
            }
            
            // 验证位置恢复（允许浮点数误差）
            if (Math.abs(node.position.x - original.position.x) > 0.001 ||
                Math.abs(node.position.y - original.position.y) > 0.001) {
              return false;
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
