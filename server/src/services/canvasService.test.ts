import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  serializeCanvasData,
  deserializeCanvasData,
  createPersistedData,
  isValidPersistedData,
  isValidNode,
  isValidEdge,
  CanvasNode,
  CanvasEdge,
  Viewport,
  PersistedData,
} from './canvasService.js';

// 生成有效的节点类型
const nodeTypeArb = fc.constantFrom('image', 'video', 'richtext', 'comment', 'group') as fc.Arbitrary<CanvasNode['type']>;

// 生成有效的数字（排除 -0，因为 JSON 序列化会将 -0 转为 0）
const safeDouble = (min: number, max: number) => 
  fc.double({ min, max, noNaN: true }).map(n => Object.is(n, -0) ? 0 : n);

// 生成有效的位置
const positionArb = fc.record({
  x: safeDouble(-10000, 10000),
  y: safeDouble(-10000, 10000),
});

// 生成有效的视口
const viewportArb: fc.Arbitrary<Viewport> = fc.record({
  x: safeDouble(-10000, 10000),
  y: safeDouble(-10000, 10000),
  zoom: safeDouble(0.1, 4),
});

// 生成有效的节点数据
const nodeDataArb = fc.record({
  content: fc.string(),
  src: fc.string(),
});

// 生成有效的节点
const nodeArb: fc.Arbitrary<CanvasNode> = fc.record({
  id: fc.uuid(),
  type: nodeTypeArb,
  position: positionArb,
  data: nodeDataArb,
  width: fc.option(safeDouble(10, 2000), { nil: undefined }),
  height: fc.option(safeDouble(10, 2000), { nil: undefined }),
  zIndex: fc.option(fc.integer({ min: 0, max: 1000 }), { nil: undefined }),
  parentId: fc.option(fc.uuid(), { nil: undefined }),
});

// 生成有效的连线
const edgeArb: fc.Arbitrary<CanvasEdge> = fc.record({
  id: fc.uuid(),
  source: fc.uuid(),
  target: fc.uuid(),
  sourceHandle: fc.option(fc.string(), { nil: undefined }),
  targetHandle: fc.option(fc.string(), { nil: undefined }),
  label: fc.option(fc.string(), { nil: undefined }),
  type: fc.constant('bezier') as fc.Arbitrary<'bezier'>,
});

// 生成有效的设置
const settingsArb = fc.record({
  theme: fc.constantFrom('light', 'dark', 'system') as fc.Arbitrary<'light' | 'dark' | 'system'>,
});

// 生成有效的画布数据
const canvasDataArb = fc.record({
  nodes: fc.array(nodeArb, { maxLength: 50 }),
  edges: fc.array(edgeArb, { maxLength: 50 }),
  viewport: viewportArb,
});

// 生成有效的持久化数据
const persistedDataArb: fc.Arbitrary<PersistedData> = fc.record({
  version: fc.constant('1.0.0'),
  lastModified: fc.date().map(d => d.toISOString()),
  canvas: canvasDataArb,
  settings: settingsArb,
});

/**
 * **Feature: project-canvas, Property 16: 画布数据往返一致性**
 * **Validates: Requirements 13.2, 13.3, 14.4**
 * 
 * *对于任意* 有效的画布状态（节点、连线、视口），序列化后再反序列化应产生等价的画布状态。
 */
describe('Property 16: 画布数据往返一致性', () => {
  it('序列化后反序列化应产生等价的画布状态', () => {
    fc.assert(
      fc.property(persistedDataArb, (originalData) => {
        // 序列化
        const serialized = serializeCanvasData(originalData);
        
        // 反序列化
        const deserialized = deserializeCanvasData(serialized);
        
        // 验证反序列化成功
        expect(deserialized).not.toBeNull();
        
        // 验证数据等价
        expect(deserialized!.version).toBe(originalData.version);
        expect(deserialized!.lastModified).toBe(originalData.lastModified);
        expect(deserialized!.canvas.nodes).toEqual(originalData.canvas.nodes);
        expect(deserialized!.canvas.edges).toEqual(originalData.canvas.edges);
        expect(deserialized!.canvas.viewport).toEqual(originalData.canvas.viewport);
        expect(deserialized!.settings).toEqual(originalData.settings);
      }),
      { numRuns: 100 }
    );
  });

  it('createPersistedData 创建的数据应该是有效的', () => {
    fc.assert(
      fc.property(canvasDataArb, settingsArb, (canvas, settings) => {
        const data = createPersistedData(canvas, settings);
        
        // 验证数据结构有效
        expect(isValidPersistedData(data)).toBe(true);
        
        // 验证数据内容
        expect(data.canvas.nodes).toEqual(canvas.nodes);
        expect(data.canvas.edges).toEqual(canvas.edges);
        expect(data.canvas.viewport).toEqual(canvas.viewport);
        expect(data.settings.theme).toBe(settings.theme);
      }),
      { numRuns: 100 }
    );
  });

  it('节点数据往返一致性', () => {
    fc.assert(
      fc.property(fc.array(nodeArb, { maxLength: 20 }), (nodes) => {
        const data = createPersistedData({ nodes, edges: [], viewport: { x: 0, y: 0, zoom: 1 } });
        const serialized = serializeCanvasData(data);
        const deserialized = deserializeCanvasData(serialized);
        
        expect(deserialized).not.toBeNull();
        expect(deserialized!.canvas.nodes.length).toBe(nodes.length);
        
        // 验证每个节点
        for (let i = 0; i < nodes.length; i++) {
          expect(deserialized!.canvas.nodes[i].id).toBe(nodes[i].id);
          expect(deserialized!.canvas.nodes[i].type).toBe(nodes[i].type);
          expect(deserialized!.canvas.nodes[i].position).toEqual(nodes[i].position);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('连线数据往返一致性', () => {
    fc.assert(
      fc.property(fc.array(edgeArb, { maxLength: 20 }), (edges) => {
        const data = createPersistedData({ nodes: [], edges, viewport: { x: 0, y: 0, zoom: 1 } });
        const serialized = serializeCanvasData(data);
        const deserialized = deserializeCanvasData(serialized);
        
        expect(deserialized).not.toBeNull();
        expect(deserialized!.canvas.edges.length).toBe(edges.length);
        
        // 验证每条连线
        for (let i = 0; i < edges.length; i++) {
          expect(deserialized!.canvas.edges[i].id).toBe(edges[i].id);
          expect(deserialized!.canvas.edges[i].source).toBe(edges[i].source);
          expect(deserialized!.canvas.edges[i].target).toBe(edges[i].target);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('视口数据往返一致性', () => {
    fc.assert(
      fc.property(viewportArb, (viewport) => {
        const data = createPersistedData({ nodes: [], edges: [], viewport });
        const serialized = serializeCanvasData(data);
        const deserialized = deserializeCanvasData(serialized);
        
        expect(deserialized).not.toBeNull();
        expect(deserialized!.canvas.viewport.x).toBe(viewport.x);
        expect(deserialized!.canvas.viewport.y).toBe(viewport.y);
        expect(deserialized!.canvas.viewport.zoom).toBe(viewport.zoom);
      }),
      { numRuns: 100 }
    );
  });
});

describe('数据验证函数', () => {
  it('isValidNode 应该正确验证节点', () => {
    fc.assert(
      fc.property(nodeArb, (node) => {
        expect(isValidNode(node)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('isValidEdge 应该正确验证连线', () => {
    fc.assert(
      fc.property(edgeArb, (edge) => {
        expect(isValidEdge(edge)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('isValidPersistedData 应该正确验证持久化数据', () => {
    fc.assert(
      fc.property(persistedDataArb, (data) => {
        expect(isValidPersistedData(data)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('无效的 JSON 应该返回 null', () => {
    const invalidJsons = [
      'not json',
      '{ invalid }',
      '',
      'null',
      '[]',
    ];
    
    for (const json of invalidJsons) {
      const result = deserializeCanvasData(json);
      expect(result).toBeNull();
    }
  });

  it('缺少必需字段的数据应该返回 null', () => {
    const invalidData = [
      '{}',
      '{"version": "1.0.0"}',
      '{"version": "1.0.0", "lastModified": "2024-01-01"}',
      '{"version": "1.0.0", "lastModified": "2024-01-01", "canvas": {}}',
    ];
    
    for (const json of invalidData) {
      const result = deserializeCanvasData(json);
      expect(result).toBeNull();
    }
  });
});
