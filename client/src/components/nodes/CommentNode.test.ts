/**
 * CommentNode 属性测试
 * 
 * **Feature: project-canvas, Property 10: 评论位置持久化**
 * **Validates: Requirements 9.2, 9.4**
 * 
 * 测试评论节点的位置和内容在序列化/反序列化后保持一致
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { serializeNode, deserializeNode } from '../../registry/serializers';
import type { CanvasNode, CommentNodeData, Comment } from '../../types';

// 生成有效的评论 ID
const commentIdArb = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0);

// 生成有效的评论内容
const commentContentArb = fc.string({ minLength: 0, maxLength: 500 });

// 生成有效的 ISO 日期字符串
const isoDateArb = fc.date().map(d => d.toISOString());

// 生成单个评论
const commentArb: fc.Arbitrary<Comment> = fc.record({
  id: commentIdArb,
  content: commentContentArb,
  createdAt: isoDateArb,
});

// 生成评论数组
const commentsArb = fc.array(commentArb, { minLength: 0, maxLength: 10 });

// 生成评论节点数据
const commentNodeDataArb: fc.Arbitrary<CommentNodeData> = fc.record({
  comments: commentsArb,
  isExpanded: fc.boolean(),
});

// 生成有效的节点 ID
const nodeIdArb = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0);

// 生成有效的位置坐标（合理范围内的数值）
const positionArb = fc.record({
  x: fc.double({ min: -10000, max: 10000, noNaN: true }),
  y: fc.double({ min: -10000, max: 10000, noNaN: true }),
});

// 生成完整的评论节点
const commentNodeArb: fc.Arbitrary<CanvasNode> = fc.record({
  id: nodeIdArb,
  type: fc.constant('comment' as const),
  position: positionArb,
  data: commentNodeDataArb,
  width: fc.option(fc.nat({ max: 1000 }), { nil: undefined }),
  height: fc.option(fc.nat({ max: 1000 }), { nil: undefined }),
  zIndex: fc.option(fc.nat({ max: 100 }), { nil: undefined }),
  parentId: fc.option(nodeIdArb, { nil: undefined }),
});

describe('CommentNode 属性测试', () => {
  /**
   * **Feature: project-canvas, Property 10: 评论位置持久化**
   * **Validates: Requirements 9.2, 9.4**
   * 
   * 对于任意画布位置创建的评论点，保存后重新加载，
   * 评论点的位置坐标应与创建时一致。
   */
  it('Property 10: 评论位置持久化 - 序列化后反序列化应保持位置一致', () => {
    fc.assert(
      fc.property(commentNodeArb, (node) => {
        // 序列化节点
        const serialized = serializeNode(node);
        
        // 反序列化节点
        const deserialized = deserializeNode(serialized);
        
        // 验证位置坐标一致
        expect(deserialized.position.x).toBe(node.position.x);
        expect(deserialized.position.y).toBe(node.position.y);
        
        // 验证节点 ID 一致
        expect(deserialized.id).toBe(node.id);
        
        // 验证节点类型一致
        expect(deserialized.type).toBe('comment');
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 10: 评论位置持久化**
   * **Validates: Requirements 9.2, 9.4**
   * 
   * 评论内容在序列化/反序列化后应保持一致
   */
  it('Property 10: 评论内容持久化 - 序列化后反序列化应保持评论内容一致', () => {
    fc.assert(
      fc.property(commentNodeArb, (node) => {
        // 序列化节点
        const serialized = serializeNode(node);
        
        // 反序列化节点
        const deserialized = deserializeNode(serialized);
        
        // 获取评论数据
        const originalData = node.data as CommentNodeData;
        const deserializedData = deserialized.data as CommentNodeData;
        
        // 验证评论数量一致
        expect(deserializedData.comments.length).toBe(originalData.comments.length);
        
        // 验证每条评论内容一致
        for (let i = 0; i < originalData.comments.length; i++) {
          expect(deserializedData.comments[i].id).toBe(originalData.comments[i].id);
          expect(deserializedData.comments[i].content).toBe(originalData.comments[i].content);
          expect(deserializedData.comments[i].createdAt).toBe(originalData.comments[i].createdAt);
        }
        
        // 验证展开状态一致
        expect(deserializedData.isExpanded).toBe(originalData.isExpanded);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 10: 评论位置持久化**
   * **Validates: Requirements 9.2, 9.4**
   * 
   * 多次序列化/反序列化应保持幂等性
   */
  it('Property 10: 多次往返一致性 - 多次序列化/反序列化应保持数据一致', () => {
    fc.assert(
      fc.property(commentNodeArb, (node) => {
        // 第一次往返
        const serialized1 = serializeNode(node);
        const deserialized1 = deserializeNode(serialized1);
        
        // 第二次往返
        const serialized2 = serializeNode(deserialized1);
        const deserialized2 = deserializeNode(serialized2);
        
        // 验证两次往返后位置一致
        expect(deserialized2.position.x).toBe(deserialized1.position.x);
        expect(deserialized2.position.y).toBe(deserialized1.position.y);
        
        // 验证两次往返后评论数据一致
        const data1 = deserialized1.data as CommentNodeData;
        const data2 = deserialized2.data as CommentNodeData;
        
        expect(data2.comments.length).toBe(data1.comments.length);
        expect(data2.isExpanded).toBe(data1.isExpanded);
      }),
      { numRuns: 100 }
    );
  });
});
