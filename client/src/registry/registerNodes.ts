/**
 * 节点注册模块
 * 
 * 注册所有内置节点类型到 NodeRegistry
 * 
 * 需求: 14.1, 14.2, 14.3
 */

import { NodeRegistry } from './NodeRegistry';
import { serializeNode, deserializeNode } from './serializers';
import { ImageNode } from '../components/nodes/ImageNode';
import { VideoNode } from '../components/nodes/VideoNode';
import { RichTextNode } from '../components/nodes/RichTextNode';
import { CommentNode } from '../components/nodes/CommentNode';
import { GroupNode } from '../components/nodes/GroupNode';
import type { NodeRegistryEntry } from './types';

/**
 * 图片节点注册配置
 */
const imageNodeEntry: NodeRegistryEntry = {
  type: 'image',
  component: ImageNode,
  toolbarActions: ['copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete', 'crop'],
  serialize: serializeNode,
  deserialize: deserializeNode,
};

/**
 * 视频节点注册配置
 * 需求: 4.1, 4.2, 4.3, 4.4, 4.5
 */
const videoNodeEntry: NodeRegistryEntry = {
  type: 'video',
  component: VideoNode,
  toolbarActions: ['copy', 'enlarge', 'download', 'comment', 'bringToFront', 'sendToBack', 'delete'],
  serialize: serializeNode,
  deserialize: deserializeNode,
};

/**
 * 富文本节点注册配置
 * 需求: 5.1, 5.2, 5.3, 5.4, 5.5
 */
const richTextNodeEntry: NodeRegistryEntry = {
  type: 'richtext',
  component: RichTextNode,
  toolbarActions: ['copy', 'comment', 'bringToFront', 'sendToBack', 'delete'],
  serialize: serializeNode,
  deserialize: deserializeNode,
};

/**
 * 评论节点注册配置
 * 需求: 9.1, 9.2, 9.3, 9.4, 9.5
 */
const commentNodeEntry: NodeRegistryEntry = {
  type: 'comment',
  component: CommentNode,
  toolbarActions: ['delete'], // 评论节点只支持删除操作
  serialize: serializeNode,
  deserialize: deserializeNode,
};

/**
 * 分组节点注册配置
 * 需求: 10.1, 10.2, 10.3, 10.4, 10.5
 */
const groupNodeEntry: NodeRegistryEntry = {
  type: 'group',
  component: GroupNode,
  toolbarActions: ['delete'], // 分组节点支持删除操作（解散分组）
  serialize: serializeNode,
  deserialize: deserializeNode,
};

/**
 * 注册所有内置节点类型
 */
export function registerBuiltInNodes(): void {
  // 检查是否已注册，避免重复注册
  if (!NodeRegistry.has('image')) {
    NodeRegistry.register(imageNodeEntry);
  }
  if (!NodeRegistry.has('video')) {
    NodeRegistry.register(videoNodeEntry);
  }
  if (!NodeRegistry.has('richtext')) {
    NodeRegistry.register(richTextNodeEntry);
  }
  if (!NodeRegistry.has('comment')) {
    NodeRegistry.register(commentNodeEntry);
  }
  if (!NodeRegistry.has('group')) {
    NodeRegistry.register(groupNodeEntry);
  }
}

/**
 * 获取 React Flow 节点类型映射
 * 用于传递给 ReactFlow 组件的 nodeTypes prop
 */
export function getNodeTypes(): Record<string, React.ComponentType<any>> {
  const nodeTypes: Record<string, React.ComponentType<any>> = {};
  
  for (const entry of NodeRegistry.getAll()) {
    nodeTypes[entry.type] = entry.component;
  }
  
  return nodeTypes;
}

export { imageNodeEntry, videoNodeEntry };
