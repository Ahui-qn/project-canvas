/**
 * 图片裁剪属性测试
 * 
 * **Feature: project-canvas, Property 4: 裁剪参数持久化**
 * **Validates: Requirements 3.4**
 * 
 * 对于任意图片裁剪操作，保存后重新加载节点，
 * 裁剪参数（x, y, width, height）应与保存前完全一致。
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { serializeNode, deserializeNode } from '../../registry/serializers';
import type { CanvasNode, CropArea, ImageNodeData } from '../../types';

/**
 * 生成有效的裁剪区域
 * 裁剪区域的值必须是非负整数
 */
const cropAreaArbitrary = fc.record({
  x: fc.nat({ max: 10000 }),
  y: fc.nat({ max: 10000 }),
  width: fc.integer({ min: 1, max: 10000 }),
  height: fc.integer({ min: 1, max: 10000 }),
});

/**
 * 生成有效的图片节点数据
 */
const imageNodeDataArbitrary = fc.record({
  src: fc.webUrl(),
  alt: fc.option(fc.string({ minLength: 0, maxLength: 100 }), { nil: undefined }),
  crop: fc.option(cropAreaArbitrary, { nil: undefined }),
  statusTag: fc.option(
    fc.constantFrom('high-priority', 'in-progress', 'completed') as fc.Arbitrary<'high-priority' | 'in-progress' | 'completed'>,
    { nil: undefined }
  ),
});

/**
 * 生成有效的图片节点
 */
const imageNodeArbitrary = fc.record({
  id: fc.uuid(),
  type: fc.constant('image' as const),
  position: fc.record({
    x: fc.integer({ min: -100000, max: 100000 }),
    y: fc.integer({ min: -100000, max: 100000 }),
  }),
  data: imageNodeDataArbitrary,
  width: fc.option(fc.nat({ max: 10000 }), { nil: undefined }),
  height: fc.option(fc.nat({ max: 10000 }), { nil: undefined }),
  zIndex: fc.option(fc.nat({ max: 1000 }), { nil: undefined }),
  parentId: fc.option(fc.uuid(), { nil: undefined }),
});

describe('Property 4: 裁剪参数持久化', () => {
  /**
   * **Feature: project-canvas, Property 4: 裁剪参数持久化**
   * **Validates: Requirements 3.4**
   */
  it('对于任意图片节点，序列化后反序列化应保持裁剪参数完全一致', () => {
    fc.assert(
      fc.property(imageNodeArbitrary, (node) => {
        // 序列化节点
        const serialized = serializeNode(node as CanvasNode);
        
        // 反序列化节点
        const deserialized = deserializeNode(serialized);
        
        // 获取原始和反序列化后的裁剪参数
        const originalCrop = (node.data as ImageNodeData).crop;
        const deserializedCrop = (deserialized.data as ImageNodeData).crop;
        
        // 验证裁剪参数一致性
        if (originalCrop === undefined) {
          expect(deserializedCrop).toBeUndefined();
        } else {
          expect(deserializedCrop).toBeDefined();
          expect(deserializedCrop!.x).toBe(originalCrop.x);
          expect(deserializedCrop!.y).toBe(originalCrop.y);
          expect(deserializedCrop!.width).toBe(originalCrop.width);
          expect(deserializedCrop!.height).toBe(originalCrop.height);
        }
      }),
      { numRuns: 100 }
    );
  });

  /**
   * 验证裁剪参数的各个字段都被正确保存
   */
  it('裁剪参数的所有字段（x, y, width, height）都应被正确持久化', () => {
    fc.assert(
      fc.property(cropAreaArbitrary, (crop: CropArea) => {
        // 创建带有裁剪参数的图片节点
        const node: CanvasNode = {
          id: 'test-node',
          type: 'image',
          position: { x: 0, y: 0 },
          data: {
            src: 'http://example.com/image.jpg',
            crop,
          } as ImageNodeData,
        };
        
        // 序列化并反序列化
        const serialized = serializeNode(node);
        const deserialized = deserializeNode(serialized);
        
        // 获取反序列化后的裁剪参数
        const deserializedCrop = (deserialized.data as ImageNodeData).crop;
        
        // 验证每个字段
        expect(deserializedCrop).toBeDefined();
        expect(deserializedCrop!.x).toBe(crop.x);
        expect(deserializedCrop!.y).toBe(crop.y);
        expect(deserializedCrop!.width).toBe(crop.width);
        expect(deserializedCrop!.height).toBe(crop.height);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * 验证多次序列化/反序列化的幂等性
   */
  it('多次序列化/反序列化应保持裁剪参数不变（幂等性）', () => {
    fc.assert(
      fc.property(imageNodeArbitrary, (node) => {
        // 第一次序列化/反序列化
        const serialized1 = serializeNode(node as CanvasNode);
        const deserialized1 = deserializeNode(serialized1);
        
        // 第二次序列化/反序列化
        const serialized2 = serializeNode(deserialized1);
        const deserialized2 = deserializeNode(serialized2);
        
        // 获取裁剪参数
        const crop1 = (deserialized1.data as ImageNodeData).crop;
        const crop2 = (deserialized2.data as ImageNodeData).crop;
        
        // 验证两次结果一致
        if (crop1 === undefined) {
          expect(crop2).toBeUndefined();
        } else {
          expect(crop2).toBeDefined();
          expect(crop2!.x).toBe(crop1.x);
          expect(crop2!.y).toBe(crop1.y);
          expect(crop2!.width).toBe(crop1.width);
          expect(crop2!.height).toBe(crop1.height);
        }
      }),
      { numRuns: 100 }
    );
  });
});
