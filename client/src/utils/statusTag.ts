/**
 * 状态标签工具函数
 * 
 * 提供状态标签相关的工具函数：
 * - 更新节点状态标签
 * - 获取节点状态标签
 * - 状态标签一致性验证
 * 
 * 需求: 7.2, 7.3, 7.4
 */

import type { StatusTag, ImageNodeData, VideoNodeData, RichTextNodeData } from '../types';

// 支持状态标签的节点数据类型
export type StatusTagNodeData = ImageNodeData | VideoNodeData | RichTextNodeData;

/**
 * 检查节点数据是否支持状态标签
 */
export function supportsStatusTag(data: unknown): data is StatusTagNodeData {
  if (!data || typeof data !== 'object') return false;
  // 检查是否是支持状态标签的节点类型
  // ImageNodeData 有 src 属性
  // VideoNodeData 有 src 和 isPlaying 属性
  // RichTextNodeData 有 content 属性
  const d = data as Record<string, unknown>;
  return 'src' in d || 'content' in d;
}

/**
 * 获取节点的状态标签
 * 
 * Property 7: 状态标签一致性
 * 对于任意节点状态标签变更，变更后立即读取该节点的状态标签应返回刚设置的值。
 */
export function getStatusTag(data: unknown): StatusTag | undefined {
  if (!supportsStatusTag(data)) return undefined;
  return data.statusTag;
}

/**
 * 设置节点的状态标签
 * 返回更新后的节点数据
 * 
 * Property 7: 状态标签一致性
 * 验证: 需求 7.2, 7.3, 7.4
 */
export function setStatusTag<T extends StatusTagNodeData>(
  data: T,
  tag: StatusTag | null
): T {
  if (tag === null) {
    // 移除标签
    const { statusTag: _, ...rest } = data;
    return rest as T;
  }
  // 设置标签
  return { ...data, statusTag: tag };
}

/**
 * 验证状态标签一致性
 * 用于属性测试
 * 
 * Property 7: 状态标签一致性
 * 对于任意节点状态标签变更，变更后立即读取该节点的状态标签应返回刚设置的值。
 */
export function verifyStatusTagConsistency<T extends StatusTagNodeData>(
  data: T,
  tag: StatusTag | null
): boolean {
  const updatedData = setStatusTag(data, tag);
  const retrievedTag = getStatusTag(updatedData);
  
  if (tag === null) {
    // 移除标签后，应该返回 undefined
    return retrievedTag === undefined;
  }
  
  // 设置标签后，应该返回相同的值
  return retrievedTag === tag;
}

/**
 * 状态标签显示名称映射
 */
export const STATUS_TAG_LABELS: Record<StatusTag, string> = {
  'high-priority': '高优',
  'in-progress': '进行中',
  'completed': '完成',
};

/**
 * 状态标签 Emoji 映射
 */
export const STATUS_TAG_EMOJIS: Record<StatusTag, string> = {
  'high-priority': '🔴',
  'in-progress': '🟡',
  'completed': '🟢',
};
