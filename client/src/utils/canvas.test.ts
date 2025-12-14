import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  snapToGrid,
  snapPositionToGrid,
  clampZoom,
  calculateToolbarPosition,
  GRID_SIZE,
  ZOOM_MIN,
  ZOOM_MAX,
} from './canvas';

describe('画布工具函数', () => {
  describe('snapToGrid', () => {
    it('应该将值吸附到最近的网格点', () => {
      expect(snapToGrid(0)).toBe(0);
      expect(snapToGrid(3)).toBe(0);  // 3/8 = 0.375, round = 0
      expect(snapToGrid(4)).toBe(8);  // 4/8 = 0.5, round = 1
      expect(snapToGrid(5)).toBe(8);  // 5/8 = 0.625, round = 1
      expect(snapToGrid(8)).toBe(8);
      expect(snapToGrid(12)).toBe(16); // 12/8 = 1.5, round = 2
    });

    it('应该处理负数', () => {
      expect(snapToGrid(-3)).toEqual(0);  // -3/8 = -0.375, round = 0
      expect(snapToGrid(-4)).toEqual(0);  // -4/8 = -0.5, round = 0
      expect(snapToGrid(-5)).toBe(-8);    // -5/8 = -0.625, round = -1
      expect(snapToGrid(-8)).toBe(-8);
    });
  });

  describe('clampZoom', () => {
    it('应该约束缩放值在有效范围内', () => {
      expect(clampZoom(0.05)).toBe(ZOOM_MIN);
      expect(clampZoom(5.0)).toBe(ZOOM_MAX);
      expect(clampZoom(1.0)).toBe(1.0);
    });
  });

  describe('calculateToolbarPosition', () => {
    it('应该正确计算工具栏位置', () => {
      const result = calculateToolbarPosition({ x: 100, y: 100 }, 200, 100, 12);
      expect(result.x).toBe(150); // 100 + (200 - 100) / 2
      expect(result.y).toBe(88); // 100 - 12
    });
  });
});

/**
 * 属性测试
 */
describe('属性测试', () => {
  /**
   * **Feature: project-canvas, Property 2: 网格吸附对齐**
   * **Validates: Requirements 2.3**
   * 
   * 对于任意节点拖拽操作，当吸附功能启用时，
   * 节点最终位置的 x 和 y 坐标应为 8 的整数倍。
   */
  it('Property 2: 网格吸附后的坐标应为网格大小的整数倍', () => {
    fc.assert(
      fc.property(fc.float({ min: -10000, max: 10000, noNaN: true }), (value) => {
        const snapped = snapToGrid(value, GRID_SIZE);
        return snapped % GRID_SIZE === 0;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 1: 缩放范围约束**
   * **Validates: Requirements 2.1**
   * 
   * 对于任意缩放操作序列，画布缩放值应始终保持在 10% 到 400% 的范围内。
   */
  it('Property 1: 缩放值应始终在有效范围内', () => {
    fc.assert(
      fc.property(fc.float({ min: -100, max: 100, noNaN: true }), (zoom) => {
        const clamped = clampZoom(zoom);
        return clamped >= ZOOM_MIN && clamped <= ZOOM_MAX;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 5: 工具栏位置计算**
   * **Validates: Requirements 3.5, 4.5, 5.5, 6.1**
   * 
   * 对于任意被选中的节点，上下文工具栏的 y 坐标应等于节点顶部 y 坐标减去 12 像素，
   * x 坐标应使工具栏水平居中于节点。
   */
  it('Property 5: 工具栏应正确定位在节点上方居中', () => {
    fc.assert(
      fc.property(
        fc.record({
          nodeX: fc.float({ min: -10000, max: 10000, noNaN: true }),
          nodeY: fc.float({ min: -10000, max: 10000, noNaN: true }),
          nodeWidth: fc.float({ min: 1, max: 1000, noNaN: true }),
          toolbarWidth: fc.float({ min: 1, max: 500, noNaN: true }),
        }),
        ({ nodeX, nodeY, nodeWidth, toolbarWidth }) => {
          const offset = 12;
          const result = calculateToolbarPosition(
            { x: nodeX, y: nodeY },
            nodeWidth,
            toolbarWidth,
            offset
          );
          
          // 验证 y 坐标 = 节点 y - offset
          const yCorrect = Math.abs(result.y - (nodeY - offset)) < 0.0001;
          
          // 验证 x 坐标使工具栏居中
          const expectedX = nodeX + (nodeWidth - toolbarWidth) / 2;
          const xCorrect = Math.abs(result.x - expectedX) < 0.0001;
          
          return yCorrect && xCorrect;
        }
      ),
      { numRuns: 100 }
    );
  });
});
