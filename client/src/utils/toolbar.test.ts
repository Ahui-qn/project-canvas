/**
 * 工具栏属性测试
 * 
 * **Feature: project-canvas, Property 5: 工具栏位置计算**
 * **Feature: project-canvas, Property 6: 节点类型工具栏按钮**
 * **Validates: Requirements 3.5, 4.5, 5.5, 6.1, 6.4**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { 
  calculateToolbarPosition, 
  TOOLBAR_OFFSET_Y, 
  validateToolbarActions,
  shouldHaveCropAction,
  type NodeBounds 
} from './toolbar';

describe('工具栏位置计算', () => {
  /**
   * **Feature: project-canvas, Property 5: 工具栏位置计算**
   * **Validates: Requirements 3.5, 4.5, 5.5, 6.1**
   * 
   * 对于任意被选中的节点，上下文工具栏的 y 坐标应等于节点顶部 y 坐标减去 12 像素，
   * x 坐标应使工具栏水平居中于节点。
   */
  it('工具栏 y 坐标应等于节点顶部 y 坐标减去 12 像素', () => {
    fc.assert(
      fc.property(
        // 生成任意节点边界
        fc.record({
          x: fc.float({ min: -10000, max: 10000, noNaN: true }),
          y: fc.float({ min: -10000, max: 10000, noNaN: true }),
          width: fc.float({ min: 1, max: 2000, noNaN: true }),
          height: fc.float({ min: 1, max: 2000, noNaN: true }),
        }),
        (nodeBounds: NodeBounds) => {
          const toolbarPosition = calculateToolbarPosition(nodeBounds);
          
          // y 坐标应等于节点顶部 y 坐标减去 12 像素
          const expectedY = nodeBounds.y - TOOLBAR_OFFSET_Y;
          expect(toolbarPosition.y).toBeCloseTo(expectedY, 5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('工具栏 x 坐标应使工具栏水平居中于节点', () => {
    fc.assert(
      fc.property(
        // 生成任意节点边界
        fc.record({
          x: fc.float({ min: -10000, max: 10000, noNaN: true }),
          y: fc.float({ min: -10000, max: 10000, noNaN: true }),
          width: fc.float({ min: 1, max: 2000, noNaN: true }),
          height: fc.float({ min: 1, max: 2000, noNaN: true }),
        }),
        (nodeBounds: NodeBounds) => {
          const toolbarPosition = calculateToolbarPosition(nodeBounds);
          
          // x 坐标应等于节点中心 x 坐标
          const expectedX = nodeBounds.x + nodeBounds.width / 2;
          expect(toolbarPosition.x).toBeCloseTo(expectedX, 5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('工具栏位置计算应同时满足 x 和 y 坐标要求', () => {
    fc.assert(
      fc.property(
        // 生成任意节点边界
        fc.record({
          x: fc.float({ min: -10000, max: 10000, noNaN: true }),
          y: fc.float({ min: -10000, max: 10000, noNaN: true }),
          width: fc.float({ min: 1, max: 2000, noNaN: true }),
          height: fc.float({ min: 1, max: 2000, noNaN: true }),
        }),
        (nodeBounds: NodeBounds) => {
          const toolbarPosition = calculateToolbarPosition(nodeBounds);
          
          // 验证 y 坐标
          const expectedY = nodeBounds.y - TOOLBAR_OFFSET_Y;
          expect(toolbarPosition.y).toBeCloseTo(expectedY, 5);
          
          // 验证 x 坐标
          const expectedX = nodeBounds.x + nodeBounds.width / 2;
          expect(toolbarPosition.x).toBeCloseTo(expectedX, 5);
        }
      ),
      { numRuns: 100 }
    );
  });
});


describe('节点类型工具栏按钮', () => {
  /**
   * **Feature: project-canvas, Property 6: 节点类型工具栏按钮**
   * **Validates: Requirements 6.4**
   * 
   * 对于任意节点类型，工具栏应包含该类型注册的所有按钮；
   * 图片节点应额外包含裁剪按钮。
   */
  
  // 定义节点类型
  const nodeTypes = ['image', 'video', 'richtext', 'comment', 'group'] as const;
  
  it('图片节点应包含裁剪按钮', () => {
    fc.assert(
      fc.property(
        // 生成包含 crop 的操作列表
        fc.array(fc.constantFrom('copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete', 'crop'), { minLength: 1 }),
        (actions) => {
          // 确保包含 crop
          const actionsWithCrop = actions.includes('crop') ? actions : [...actions, 'crop'];
          const result = validateToolbarActions('image', actionsWithCrop);
          expect(result.valid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('图片节点缺少裁剪按钮时应验证失败', () => {
    fc.assert(
      fc.property(
        // 生成不包含 crop 的操作列表
        fc.array(fc.constantFrom('copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete'), { minLength: 1 }),
        (actions) => {
          // 确保不包含 crop
          const actionsWithoutCrop = actions.filter(a => a !== 'crop');
          const result = validateToolbarActions('image', actionsWithoutCrop);
          expect(result.valid).toBe(false);
          expect(result.reason).toBe('图片节点应包含裁剪按钮');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('非图片节点不应包含裁剪按钮', () => {
    fc.assert(
      fc.property(
        // 生成非图片节点类型
        fc.constantFrom('video', 'richtext', 'comment', 'group'),
        // 生成不包含 crop 的操作列表
        fc.array(fc.constantFrom('copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete'), { minLength: 1 }),
        (nodeType, actions) => {
          const actionsWithoutCrop = actions.filter(a => a !== 'crop');
          const result = validateToolbarActions(nodeType, actionsWithoutCrop);
          expect(result.valid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('非图片节点包含裁剪按钮时应验证失败', () => {
    fc.assert(
      fc.property(
        // 生成非图片节点类型
        fc.constantFrom('video', 'richtext', 'comment', 'group'),
        // 生成包含 crop 的操作列表
        fc.array(fc.constantFrom('copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete'), { minLength: 0 }),
        (nodeType, actions) => {
          const actionsWithCrop = [...actions, 'crop'];
          const result = validateToolbarActions(nodeType, actionsWithCrop);
          expect(result.valid).toBe(false);
          expect(result.reason).toBe('非图片节点不应包含裁剪按钮');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('shouldHaveCropAction 应正确判断节点类型', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...nodeTypes),
        (nodeType) => {
          const shouldHaveCrop = shouldHaveCropAction(nodeType);
          if (nodeType === 'image') {
            expect(shouldHaveCrop).toBe(true);
          } else {
            expect(shouldHaveCrop).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
