/**
 * VideoNode 属性测试
 * 
 * **Feature: project-canvas, Property 20: 静音状态切换**
 * **Validates: Requirements 4.4**
 * 
 * 测试静音状态切换的幂等性：
 * 对于任意视频节点，连续两次点击静音按钮后，静音状态应恢复到初始状态
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { toggleMuteState } from './VideoNode';

describe('VideoNode - Property 20: 静音状态切换', () => {
  /**
   * **Feature: project-canvas, Property 20: 静音状态切换**
   * **Validates: Requirements 4.4**
   * 
   * 属性：对于任意初始静音状态，连续两次切换后应恢复到初始状态（幂等性）
   * 
   * 这是一个往返属性测试：toggle(toggle(state)) === state
   */
  it('连续两次切换静音状态应恢复到初始状态', () => {
    fc.assert(
      fc.property(
        fc.boolean(), // 任意初始静音状态
        (initialMuted: boolean) => {
          // 第一次切换
          const afterFirstToggle = toggleMuteState(initialMuted);
          
          // 第二次切换
          const afterSecondToggle = toggleMuteState(afterFirstToggle);
          
          // 验证：两次切换后应恢复到初始状态
          expect(afterSecondToggle).toBe(initialMuted);
        }
      ),
      { numRuns: 100 } // 运行 100 次迭代
    );
  });

  /**
   * **Feature: project-canvas, Property 20: 静音状态切换**
   * **Validates: Requirements 4.4**
   * 
   * 属性：单次切换应改变状态
   */
  it('单次切换应改变静音状态', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        (initialMuted: boolean) => {
          const afterToggle = toggleMuteState(initialMuted);
          
          // 验证：切换后状态应该改变
          expect(afterToggle).toBe(!initialMuted);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 20: 静音状态切换**
   * **Validates: Requirements 4.4**
   * 
   * 属性：任意次数的偶数次切换应恢复到初始状态
   */
  it('偶数次切换应恢复到初始状态', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.integer({ min: 1, max: 50 }), // 1-50 次偶数切换（实际切换 2n 次）
        (initialMuted: boolean, n: number) => {
          let currentState = initialMuted;
          
          // 执行 2n 次切换
          for (let i = 0; i < n * 2; i++) {
            currentState = toggleMuteState(currentState);
          }
          
          // 验证：偶数次切换后应恢复到初始状态
          expect(currentState).toBe(initialMuted);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 20: 静音状态切换**
   * **Validates: Requirements 4.4**
   * 
   * 属性：任意次数的奇数次切换应改变状态
   */
  it('奇数次切换应改变状态', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.integer({ min: 0, max: 49 }), // 0-49，实际切换 2n+1 次
        (initialMuted: boolean, n: number) => {
          let currentState = initialMuted;
          
          // 执行 2n+1 次切换
          for (let i = 0; i < n * 2 + 1; i++) {
            currentState = toggleMuteState(currentState);
          }
          
          // 验证：奇数次切换后状态应该改变
          expect(currentState).toBe(!initialMuted);
        }
      ),
      { numRuns: 100 }
    );
  });
});
