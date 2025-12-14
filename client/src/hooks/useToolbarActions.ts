/**
 * 工具栏操作 Hook
 * 
 * 处理上下文工具栏的各种操作
 * - 复制、删除、层级调整功能
 * - 放大（Lightbox）、下载功能
 * 
 * 需求: 6.5
 */

import { useCallback } from 'react';
import type { Node } from '@xyflow/react';
import type { ToolbarAction, ImageNodeData, VideoNodeData } from '../types';

export interface UseToolbarActionsOptions {
  /** 节点列表 */
  nodes: Node[];
  /** 设置节点列表 */
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  /** 打开 Lightbox 回调 */
  onOpenLightbox?: (src: string, type: 'image' | 'video') => void;
  /** 打开裁剪模态框回调 */
  onOpenCrop?: (nodeId: string, src: string) => void;
  /** 进入评论模式回调 */
  onEnterCommentMode?: () => void;
}

export interface UseToolbarActionsReturn {
  /** 处理工具栏操作 */
  handleAction: (nodeId: string, action: ToolbarAction) => void;
}

/**
 * 生成唯一 ID
 */
function generateId(): string {
  return `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 工具栏操作 Hook
 */
export function useToolbarActions({
  nodes,
  setNodes,
  onOpenLightbox,
  onOpenCrop,
  onEnterCommentMode,
}: UseToolbarActionsOptions): UseToolbarActionsReturn {
  
  /**
   * 复制节点
   */
  const copyNode = useCallback((nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const newNode: Node = {
      ...node,
      id: generateId(),
      position: {
        x: node.position.x + 20,
        y: node.position.y + 20,
      },
      selected: false,
    };

    setNodes(nds => [...nds, newNode]);
  }, [nodes, setNodes]);

  /**
   * 删除节点
   */
  const deleteNode = useCallback((nodeId: string) => {
    setNodes(nds => nds.filter(n => n.id !== nodeId));
  }, [setNodes]);

  /**
   * 置顶节点（提高 zIndex）
   */
  const bringToFront = useCallback((nodeId: string) => {
    setNodes(nds => {
      // 找到当前最大的 zIndex
      const maxZIndex = Math.max(...nds.map(n => n.zIndex ?? 0), 0);
      
      return nds.map(n => {
        if (n.id === nodeId) {
          return { ...n, zIndex: maxZIndex + 1 };
        }
        return n;
      });
    });
  }, [setNodes]);

  /**
   * 置底节点（降低 zIndex）
   */
  const sendToBack = useCallback((nodeId: string) => {
    setNodes(nds => {
      // 找到当前最小的 zIndex
      const minZIndex = Math.min(...nds.map(n => n.zIndex ?? 0), 0);
      
      return nds.map(n => {
        if (n.id === nodeId) {
          return { ...n, zIndex: minZIndex - 1 };
        }
        return n;
      });
    });
  }, [setNodes]);

  /**
   * 放大查看（Lightbox）
   */
  const enlargeNode = useCallback((nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    if (node.type === 'image') {
      const data = node.data as unknown as ImageNodeData;
      onOpenLightbox?.(data.src, 'image');
    } else if (node.type === 'video') {
      const data = node.data as unknown as VideoNodeData;
      onOpenLightbox?.(data.src, 'video');
    }
  }, [nodes, onOpenLightbox]);

  /**
   * 下载节点内容
   */
  const downloadNode = useCallback((nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    let src: string | undefined;
    let filename: string;

    if (node.type === 'image') {
      const data = node.data as unknown as ImageNodeData;
      src = data.src;
      filename = data.alt || 'image';
    } else if (node.type === 'video') {
      const data = node.data as unknown as VideoNodeData;
      src = data.src;
      filename = 'video';
    } else {
      return;
    }

    if (src) {
      // 创建下载链接
      const link = document.createElement('a');
      link.href = src;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [nodes]);

  /**
   * 打开裁剪模态框
   */
  const openCrop = useCallback((nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || node.type !== 'image') return;

    const data = node.data as unknown as ImageNodeData;
    onOpenCrop?.(nodeId, data.src);
  }, [nodes, onOpenCrop]);

  /**
   * 进入评论模式
   */
  const enterCommentMode = useCallback(() => {
    onEnterCommentMode?.();
  }, [onEnterCommentMode]);

  /**
   * 处理工具栏操作
   */
  const handleAction = useCallback((nodeId: string, action: ToolbarAction) => {
    switch (action) {
      case 'copy':
        copyNode(nodeId);
        break;
      case 'delete':
        deleteNode(nodeId);
        break;
      case 'bringToFront':
        bringToFront(nodeId);
        break;
      case 'sendToBack':
        sendToBack(nodeId);
        break;
      case 'enlarge':
        enlargeNode(nodeId);
        break;
      case 'download':
        downloadNode(nodeId);
        break;
      case 'crop':
        openCrop(nodeId);
        break;
      case 'comment':
        enterCommentMode();
        break;
    }
  }, [copyNode, deleteNode, bringToFront, sendToBack, enlargeNode, downloadNode, openCrop, enterCommentMode]);

  return { handleAction };
}

export default useToolbarActions;
