/**
 * 搜索功能属性测试
 * 
 * **Feature: project-canvas, Property 15: 搜索结果准确性**
 * **Validates: Requirements 12.2, 12.3**
 * 
 * Property 15: 搜索结果准确性
 * 对于任意搜索关键词，返回的结果集应包含且仅包含内容中含有该关键词的文本节点和批注。
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  searchNodes,
  extractTextContent,
  textContainsKeyword,
  highlightKeyword,
  type SearchResult,
} from './search';
import type { Node } from '@xyflow/react';
import type { RichTextNodeData, CommentNodeData, Comment } from '../types';

// 生成非空字符串（用于关键词）
const nonEmptyStringArb = fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0);

// 生成评论
const commentArb: fc.Arbitrary<Comment> = fc.record({
  id: fc.uuid(),
  content: fc.string({ minLength: 0, maxLength: 200 }),
  createdAt: fc.date().map(d => d.toISOString()),
});

// 生成富文本节点数据
const richTextNodeDataArb: fc.Arbitrary<RichTextNodeData> = fc.record({
  content: fc.string({ minLength: 0, maxLength: 500 }),
  backgroundColor: fc.option(fc.hexaString(), { nil: undefined }),
  statusTag: fc.option(
    fc.constantFrom('high-priority' as const, 'in-progress' as const, 'completed' as const),
    { nil: undefined }
  ),
});

// 生成评论节点数据
const commentNodeDataArb: fc.Arbitrary<CommentNodeData> = fc.record({
  comments: fc.array(commentArb, { minLength: 0, maxLength: 5 }),
  isExpanded: fc.boolean(),
});

// 生成位置
const positionArb = fc.record({
  x: fc.integer({ min: -10000, max: 10000 }),
  y: fc.integer({ min: -10000, max: 10000 }),
});

// 生成富文本节点
const richTextNodeArb: fc.Arbitrary<Node> = fc.record({
  id: fc.uuid(),
  type: fc.constant('richtext' as const),
  position: positionArb,
  data: richTextNodeDataArb,
});

// 生成评论节点
const commentNodeArb: fc.Arbitrary<Node> = fc.record({
  id: fc.uuid(),
  type: fc.constant('comment' as const),
  position: positionArb,
  data: commentNodeDataArb,
});

// 生成其他类型节点（不应被搜索到）
const otherNodeArb: fc.Arbitrary<Node> = fc.record({
  id: fc.uuid(),
  type: fc.constantFrom('image', 'video', 'group'),
  position: positionArb,
  data: fc.record({
    src: fc.webUrl(),
  }),
});

// 生成混合节点列表
const mixedNodesArb = fc.array(
  fc.oneof(richTextNodeArb, commentNodeArb, otherNodeArb),
  { minLength: 0, maxLength: 20 }
);

describe('Property 15: 搜索结果准确性', () => {
  /**
   * **Feature: project-canvas, Property 15: 搜索结果准确性**
   * **Validates: Requirements 12.2, 12.3**
   * 
   * 对于任意搜索关键词，返回的结果集应包含且仅包含内容中含有该关键词的文本节点和批注。
   */
  it('搜索结果应只包含含有关键词的文本节点和批注', () => {
    fc.assert(
      fc.property(
        mixedNodesArb,
        nonEmptyStringArb,
        (nodes, keyword) => {
          const results = searchNodes(nodes, keyword);
          
          // 验证每个结果都确实包含关键词
          for (const result of results) {
            const node = nodes.find(n => n.id === result.nodeId);
            expect(node).toBeDefined();
            
            if (result.nodeType === 'richtext') {
              const data = node!.data as RichTextNodeData;
              const textContent = extractTextContent(data.content || '');
              expect(textContainsKeyword(textContent, keyword)).toBe(true);
            } else if (result.nodeType === 'comment') {
              const data = node!.data as CommentNodeData;
              const hasMatch = data.comments.some(c => 
                textContainsKeyword(c.content, keyword)
              );
              expect(hasMatch).toBe(true);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 15: 搜索结果准确性**
   * **Validates: Requirements 12.2, 12.3**
   * 
   * 所有包含关键词的节点都应该出现在搜索结果中
   */
  it('所有包含关键词的节点都应该出现在搜索结果中', () => {
    fc.assert(
      fc.property(
        mixedNodesArb,
        nonEmptyStringArb,
        (nodes, keyword) => {
          const results = searchNodes(nodes, keyword);
          const resultNodeIds = new Set(results.map(r => r.nodeId));
          
          // 检查所有应该匹配的节点是否都在结果中
          for (const node of nodes) {
            if (node.type === 'richtext') {
              const data = node.data as RichTextNodeData;
              const textContent = extractTextContent(data.content || '');
              if (textContainsKeyword(textContent, keyword)) {
                expect(resultNodeIds.has(node.id)).toBe(true);
              }
            } else if (node.type === 'comment') {
              const data = node.data as CommentNodeData;
              const hasMatch = data.comments.some(c => 
                textContainsKeyword(c.content, keyword)
              );
              if (hasMatch) {
                expect(resultNodeIds.has(node.id)).toBe(true);
              }
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 15: 搜索结果准确性**
   * **Validates: Requirements 12.2**
   * 
   * 搜索结果不应包含其他类型的节点（如图片、视频、分组）
   */
  it('搜索结果不应包含非文本类型的节点', () => {
    fc.assert(
      fc.property(
        mixedNodesArb,
        nonEmptyStringArb,
        (nodes, keyword) => {
          const results = searchNodes(nodes, keyword);
          
          // 验证结果只包含 richtext 和 comment 类型
          for (const result of results) {
            expect(['richtext', 'comment']).toContain(result.nodeType);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 15: 搜索结果准确性**
   * **Validates: Requirements 12.2, 12.3**
   * 
   * 空关键词应返回空结果
   */
  it('空关键词应返回空结果', () => {
    fc.assert(
      fc.property(
        mixedNodesArb,
        (nodes) => {
          // 空字符串
          expect(searchNodes(nodes, '')).toEqual([]);
          // 只有空格
          expect(searchNodes(nodes, '   ')).toEqual([]);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: project-canvas, Property 15: 搜索结果准确性**
   * **Validates: Requirements 12.3**
   * 
   * 搜索应不区分大小写
   */
  it('搜索应不区分大小写', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 10 }).filter(s => /^[a-zA-Z]+$/.test(s)),
        (keyword) => {
          const content = `This is a test with ${keyword} in it`;
          const node: Node = {
            id: 'test-node',
            type: 'richtext',
            position: { x: 0, y: 0 },
            data: { content } as RichTextNodeData,
          };
          
          // 使用不同大小写搜索
          const lowerResults = searchNodes([node], keyword.toLowerCase());
          const upperResults = searchNodes([node], keyword.toUpperCase());
          const mixedResults = searchNodes([node], keyword);
          
          // 所有搜索应该返回相同数量的结果
          expect(lowerResults.length).toBe(upperResults.length);
          expect(lowerResults.length).toBe(mixedResults.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('extractTextContent 辅助函数', () => {
  it('应正确从 HTML 中提取纯文本', () => {
    // 生成不包含 HTML 特殊字符的文本（避免 <, >, & 等被解析为 HTML）
    const safeTextArb = fc.string({ minLength: 0, maxLength: 100 })
      .filter(s => !/[<>&]/.test(s));
    
    fc.assert(
      fc.property(
        safeTextArb,
        (text) => {
          // 包装在 HTML 标签中
          const html = `<p>${text}</p>`;
          const extracted = extractTextContent(html);
          
          // 提取的文本应包含原始文本（去除多余空格后）
          const normalizedText = text.replace(/\s+/g, ' ').trim();
          const normalizedExtracted = extracted.replace(/\s+/g, ' ').trim();
          
          // 如果原始文本非空，提取结果应包含它
          if (normalizedText) {
            expect(normalizedExtracted).toContain(normalizedText);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('应正确处理 HTML 实体', () => {
    expect(extractTextContent('&amp;')).toBe('&');
    expect(extractTextContent('&lt;')).toBe('<');
    expect(extractTextContent('&gt;')).toBe('>');
    expect(extractTextContent('&quot;')).toBe('"');
    expect(extractTextContent('&nbsp;')).toBe('');
  });
});

describe('highlightKeyword 辅助函数', () => {
  /**
   * 高亮结果应正确标记匹配的文本
   */
  it('高亮结果应正确标记匹配的文本', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 10 }).filter(s => s.trim().length > 0),
        (text, keyword) => {
          const result = highlightKeyword(text, keyword);
          
          // 重组文本应等于原始文本
          const reconstructed = result.map(p => p.text).join('');
          expect(reconstructed).toBe(text);
          
          // 如果文本包含关键词，应有高亮部分
          if (textContainsKeyword(text, keyword)) {
            const hasHighlight = result.some(p => p.highlighted);
            expect(hasHighlight).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('空关键词应返回原始文本（无高亮）', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100 }),
        (text) => {
          const result = highlightKeyword(text, '');
          expect(result).toEqual([{ text, highlighted: false }]);
          
          const resultWithSpaces = highlightKeyword(text, '   ');
          expect(resultWithSpaces).toEqual([{ text, highlighted: false }]);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('textContainsKeyword 辅助函数', () => {
  it('应正确检测关键词存在', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 10 }).filter(s => s.trim().length > 0),
        (prefix, keyword) => {
          // 构造包含关键词的文本
          const textWithKeyword = `${prefix}${keyword}`;
          expect(textContainsKeyword(textWithKeyword, keyword)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('空关键词应返回 false', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100 }),
        (text) => {
          expect(textContainsKeyword(text, '')).toBe(false);
          expect(textContainsKeyword(text, '   ')).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});
