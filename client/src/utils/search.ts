/**
 * 全局搜索工具函数
 * 
 * 实现画布内容搜索功能：
 * - 搜索文本节点（RichTextNode）内容
 * - 搜索批注（CommentNode）内容
 * - 返回匹配的节点列表
 * 
 * 需求: 12.2, 12.3
 */

import type { Node } from '@xyflow/react';
import type { RichTextNodeData, CommentNodeData } from '../types';

// 搜索结果项
export interface SearchResult {
  nodeId: string;
  nodeType: 'richtext' | 'comment';
  matchedText: string;
  position: { x: number; y: number };
}

/**
 * 从 HTML/Markdown 内容中提取纯文本
 */
export function extractTextContent(html: string): string {
  // 移除 HTML 标签，保留文本内容
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 检查文本是否包含搜索关键词（不区分大小写）
 */
export function textContainsKeyword(text: string, keyword: string): boolean {
  if (!keyword || keyword.trim() === '') {
    return false;
  }
  return text.toLowerCase().includes(keyword.toLowerCase());
}

/**
 * 搜索画布中的节点
 * 
 * @param nodes - 画布节点列表
 * @param keyword - 搜索关键词
 * @returns 匹配的搜索结果列表
 * 
 * Property 15: 搜索结果准确性
 * 对于任意搜索关键词，返回的结果集应包含且仅包含内容中含有该关键词的文本节点和批注。
 * 验证: 需求 12.2, 12.3
 */
export function searchNodes(nodes: Node[], keyword: string): SearchResult[] {
  if (!keyword || keyword.trim() === '') {
    return [];
  }

  const results: SearchResult[] = [];
  const normalizedKeyword = keyword.trim();

  for (const node of nodes) {
    // 搜索富文本节点
    if (node.type === 'richtext') {
      const data = node.data as RichTextNodeData;
      const textContent = extractTextContent(data.content || '');
      
      if (textContainsKeyword(textContent, normalizedKeyword)) {
        results.push({
          nodeId: node.id,
          nodeType: 'richtext',
          matchedText: textContent.substring(0, 100), // 截取前100字符作为预览
          position: node.position,
        });
      }
    }
    
    // 搜索评论节点
    if (node.type === 'comment') {
      const data = node.data as CommentNodeData;
      const comments = data.comments || [];
      
      // 检查所有评论内容
      for (const comment of comments) {
        if (textContainsKeyword(comment.content, normalizedKeyword)) {
          results.push({
            nodeId: node.id,
            nodeType: 'comment',
            matchedText: comment.content.substring(0, 100),
            position: node.position,
          });
          break; // 每个节点只添加一次
        }
      }
    }
  }

  return results;
}

/**
 * 高亮文本中的关键词
 * 
 * @param text - 原始文本
 * @param keyword - 要高亮的关键词
 * @returns 带有高亮标记的文本片段数组
 */
export function highlightKeyword(
  text: string,
  keyword: string
): { text: string; highlighted: boolean }[] {
  if (!keyword || keyword.trim() === '') {
    return [{ text, highlighted: false }];
  }

  const normalizedKeyword = keyword.trim().toLowerCase();
  const result: { text: string; highlighted: boolean }[] = [];
  let lastIndex = 0;
  const lowerText = text.toLowerCase();

  let index = lowerText.indexOf(normalizedKeyword, lastIndex);
  while (index !== -1) {
    // 添加匹配前的文本
    if (index > lastIndex) {
      result.push({
        text: text.substring(lastIndex, index),
        highlighted: false,
      });
    }
    
    // 添加匹配的文本（保留原始大小写）
    result.push({
      text: text.substring(index, index + keyword.length),
      highlighted: true,
    });
    
    lastIndex = index + keyword.length;
    index = lowerText.indexOf(normalizedKeyword, lastIndex);
  }

  // 添加剩余文本
  if (lastIndex < text.length) {
    result.push({
      text: text.substring(lastIndex),
      highlighted: false,
    });
  }

  return result.length > 0 ? result : [{ text, highlighted: false }];
}
