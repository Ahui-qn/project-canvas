import type { CanvasNode, ImageNodeData, VideoNodeData, RichTextNodeData, CommentNodeData, GroupNodeData } from '../types'
import type { SerializedNode } from './types'

/**
 * 通用序列化函数
 * 将 CanvasNode 转换为可存储的 SerializedNode 格式
 */
export function serializeNode(node: CanvasNode): SerializedNode {
  return {
    id: node.id,
    type: node.type,
    position: { ...node.position },
    data: serializeNodeData(node.type, node.data),
    width: node.width,
    height: node.height,
    zIndex: node.zIndex,
    parentId: node.parentId,
  }
}

/**
 * 通用反序列化函数
 * 将 SerializedNode 转换回 CanvasNode
 */
export function deserializeNode(data: SerializedNode): CanvasNode {
  return {
    id: data.id,
    type: data.type as CanvasNode['type'],
    position: { ...data.position },
    data: deserializeNodeData(data.type, data.data),
    width: data.width,
    height: data.height,
    zIndex: data.zIndex,
    parentId: data.parentId,
  }
}

/**
 * 根据节点类型序列化节点数据
 */
function serializeNodeData(type: string, data: CanvasNode['data']): Record<string, unknown> {
  switch (type) {
    case 'image':
      return serializeImageData(data as ImageNodeData)
    case 'video':
      return serializeVideoData(data as VideoNodeData)
    case 'richtext':
      return serializeRichTextData(data as RichTextNodeData)
    case 'comment':
      return serializeCommentData(data as CommentNodeData)
    case 'group':
      return serializeGroupData(data as GroupNodeData)
    default:
      // 对于未知类型，直接返回数据的浅拷贝
      return { ...(data as unknown as Record<string, unknown>) }
  }
}

/**
 * 根据节点类型反序列化节点数据
 */
function deserializeNodeData(type: string, data: Record<string, unknown>): CanvasNode['data'] {
  switch (type) {
    case 'image':
      return deserializeImageData(data)
    case 'video':
      return deserializeVideoData(data)
    case 'richtext':
      return deserializeRichTextData(data)
    case 'comment':
      return deserializeCommentData(data)
    case 'group':
      return deserializeGroupData(data)
    default:
      // 对于未知类型，返回原始数据
      return data as unknown as CanvasNode['data']
  }
}

// ============ 图片节点序列化 ============

function serializeImageData(data: ImageNodeData): Record<string, unknown> {
  return {
    src: data.src,
    alt: data.alt,
    crop: data.crop ? { ...data.crop } : undefined,
    statusTag: data.statusTag,
  }
}

function deserializeImageData(data: Record<string, unknown>): ImageNodeData {
  const cropData = data.crop as Record<string, number> | undefined
  return {
    src: data.src as string,
    alt: data.alt as string | undefined,
    crop: cropData ? {
      x: cropData.x,
      y: cropData.y,
      width: cropData.width,
      height: cropData.height,
    } : undefined,
    statusTag: data.statusTag as ImageNodeData['statusTag'],
  }
}

// ============ 视频节点序列化 ============

function serializeVideoData(data: VideoNodeData): Record<string, unknown> {
  return {
    src: data.src,
    thumbnail: data.thumbnail,
    isPlaying: data.isPlaying,
    isMuted: data.isMuted,
    statusTag: data.statusTag,
  }
}

function deserializeVideoData(data: Record<string, unknown>): VideoNodeData {
  return {
    src: data.src as string,
    thumbnail: data.thumbnail as string | undefined,
    isPlaying: Boolean(data.isPlaying),
    isMuted: Boolean(data.isMuted),
    statusTag: data.statusTag as VideoNodeData['statusTag'],
  }
}

// ============ 富文本节点序列化 ============

function serializeRichTextData(data: RichTextNodeData): Record<string, unknown> {
  return {
    content: data.content,
    backgroundColor: data.backgroundColor,
    statusTag: data.statusTag,
  }
}

function deserializeRichTextData(data: Record<string, unknown>): RichTextNodeData {
  return {
    content: data.content as string,
    backgroundColor: data.backgroundColor as string | undefined,
    statusTag: data.statusTag as RichTextNodeData['statusTag'],
  }
}

// ============ 评论节点序列化 ============

function serializeCommentData(data: CommentNodeData): Record<string, unknown> {
  return {
    comments: data.comments.map(comment => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt,
    })),
    isExpanded: data.isExpanded,
  }
}

function deserializeCommentData(data: Record<string, unknown>): CommentNodeData {
  const comments = (data.comments as Array<Record<string, unknown>>) || []
  return {
    comments: comments.map(comment => ({
      id: comment.id as string,
      content: comment.content as string,
      createdAt: comment.createdAt as string,
    })),
    isExpanded: Boolean(data.isExpanded),
  }
}

// ============ 分组节点序列化 ============

function serializeGroupData(data: GroupNodeData): Record<string, unknown> {
  return {
    label: data.label,
    childIds: [...data.childIds],
  }
}

function deserializeGroupData(data: Record<string, unknown>): GroupNodeData {
  return {
    label: data.label as string | undefined,
    childIds: [...((data.childIds as string[]) || [])],
  }
}
