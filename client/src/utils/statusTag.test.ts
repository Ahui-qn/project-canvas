/**
 * 状态标签属性测试
 * 
 * **Feature: project-canvas, Property 7: 状态标签一致性**
 * **Validates: Requirements 7.2, 7.3, 7.4**
 * 
 * Property 7: 状态标签一致性
 * 对于任意节点状态标签变更，变更后立即读取该节点的状态标签应返回刚设置的值。
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  setStatusTag,
  getStatusTag,
  verifyStatusTagConsistency,
  supportsStatusTag,
} from './statusTag';
import type { StatusTag, ImageNodeData, VideoNodeData, RichTextNodeData } from '../types';

// 状态标签生成器
const statusTagArb = fc.constantFrom<StatusTag>('high-priority', 'in-progress', 'completed');

// 可空状态标签生成器（包含 null 用于移除标签）
const nullableStatusTagArb = fc.oneof(
  statusTagArb,
  fc.constant(null)
);

// 图片节点数据生成器
const imageNodeDataArb: fc.Arbitrary<ImageNodeData> = fc.record({
  src: fc.webUrl(),
  alt: fc.option(fc.string(), { nil: undefined }),
  crop: fc.option(
    fc.record({
      x: fc.nat(1000),
      y: fc.nat(1000),
      width: fc.integer({ min: 1, max: 1000 }),
      height: fc.integer({ min: 1, max: 1000 }),
    }),
    { nil: undefined }
  ),
  statusTag: fc.option(statusTagArb, { nil: undefined }),
});

// 视频节点数据生成器
const videoNodeDataArb: fc.Arbitrary<VideoNodeData> = fc.record({
  src: fc.webUrl(),
  thumbnail: fc.option(fc.webUrl(), { nil: undefined }),
  isPlaying: fc.boolean(),
  isMuted: fc.boolean(),
  statusTag: fc.option(statusTagArb, { nil: undefined }),
});

// 富文本节点数据生成器
const richTextNodeDataArb: fc.Arbitrary<RichTextNodeData> = fc.record({
  content: fc.string(),
  backgroundColor: fc.option(fc.hexaString(), { nil: undefined }),
  statusTag: fc.option(statusTagArb, { nil: undefined }),
});

// 支持状态标签的节点数据生成器
const statusTagNodeDataArb = fc.oneof(
  imageNodeDataArb,
  videoNodeDataArb,
  richTextNodeDataArb
);

describe('Property 7: 状态标签一致性', () => {
  /**
   * **Feature: project-canvas, Property 7: 状态标签一致性**
   * **Validates: Requirements 7.2, 7.3, 7.4**
   * 
   * 对于任意节点状态标签变更，变更后立即读取该节点的状态标签应返回刚设置的值。
   */
  it('设置状态标签后立即读取应返回相同的值', () => {
    fc.assert(
      fc.property(
        statusTagNodeDataArb,
        statusTagArb,
        (nodeData, tag) => {
          // 设置状态标签
          const updatedData = setStatusTag(nodeData, tag);
          
          // 立即读取状态标签
          const retrievedTag = getStatusTag(updatedData);
          
          // 验证读取的值与设置的值相同
          expect(retrievedTag).toBe(tag);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 7: 状态标签一致性**
   * **Validates: Requirements 7.3**
   * 
   * 移除状态标签后，读取应返回 undefined
   */
  it('移除状态标签后读取应返回 undefined', () => {
    fc.assert(
      fc.property(
        statusTagNodeDataArb,
        (nodeData) => {
          // 先设置一个状态标签
          const withTag = setStatusTag(nodeData, 'high-priority');
          
          // 然后移除状态标签
          const withoutTag = setStatusTag(withTag, null);
          
          // 读取状态标签应返回 undefined
          const retrievedTag = getStatusTag(withoutTag);
          expect(retrievedTag).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 7: 状态标签一致性**
   * **Validates: Requirements 7.2, 7.3, 7.4**
   * 
   * 使用 verifyStatusTagConsistency 辅助函数验证一致性
   */
  it('verifyStatusTagConsistency 应对所有有效输入返回 true', () => {
    fc.assert(
      fc.property(
        statusTagNodeDataArb,
        nullableStatusTagArb,
        (nodeData, tag) => {
          // 验证一致性
          const isConsistent = verifyStatusTagConsistency(nodeData, tag);
          expect(isConsistent).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 7: 状态标签一致性**
   * **Validates: Requirements 7.2**
   * 
   * 更改状态标签不应影响节点的其他数据
   */
  it('更改状态标签不应影响节点的其他数据', () => {
    fc.assert(
      fc.property(
        imageNodeDataArb,
        statusTagArb,
        (nodeData, tag) => {
          // 设置状态标签
          const updatedData = setStatusTag(nodeData, tag);
          
          // 验证其他字段保持不变
          expect(updatedData.src).toBe(nodeData.src);
          expect(updatedData.alt).toBe(nodeData.alt);
          expect(updatedData.crop).toEqual(nodeData.crop);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 7: 状态标签一致性**
   * **Validates: Requirements 7.4**
   * 
   * 连续设置不同状态标签，最后一次设置的值应被保留
   */
  it('连续设置不同状态标签，最后一次设置的值应被保留', () => {
    fc.assert(
      fc.property(
        statusTagNodeDataArb,
        fc.array(statusTagArb, { minLength: 1, maxLength: 10 }),
        (nodeData, tags) => {
          // 连续设置状态标签
          let currentData = nodeData;
          for (const tag of tags) {
            currentData = setStatusTag(currentData, tag);
          }
          
          // 最后一次设置的值应被保留
          const lastTag = tags[tags.length - 1];
          const retrievedTag = getStatusTag(currentData);
          expect(retrievedTag).toBe(lastTag);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('supportsStatusTag 辅助函数', () => {
  it('应正确识别支持状态标签的节点数据', () => {
    fc.assert(
      fc.property(
        statusTagNodeDataArb,
        (nodeData) => {
          expect(supportsStatusTag(nodeData)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('应拒绝不支持状态标签的数据', () => {
    // null 和 undefined
    expect(supportsStatusTag(null)).toBe(false);
    expect(supportsStatusTag(undefined)).toBe(false);
    
    // 非对象类型
    expect(supportsStatusTag('string')).toBe(false);
    expect(supportsStatusTag(123)).toBe(false);
    expect(supportsStatusTag(true)).toBe(false);
    
    // 空对象
    expect(supportsStatusTag({})).toBe(false);
  });
});
