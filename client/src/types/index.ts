// 节点状态标签类型
export type StatusTag = 'high-priority' | 'in-progress' | 'completed'

// 裁剪区域
export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

// 图片节点数据
export interface ImageNodeData {
  src: string
  alt?: string
  crop?: CropArea
  statusTag?: StatusTag
}

// 视频节点数据
export interface VideoNodeData {
  src: string
  thumbnail?: string
  isPlaying: boolean
  isMuted: boolean
  statusTag?: StatusTag
}

// 富文本节点数据
export interface RichTextNodeData {
  content: string
  backgroundColor?: string
  statusTag?: StatusTag
}

// 评论
export interface Comment {
  id: string
  content: string
  createdAt: string
}

// 评论节点数据
export interface CommentNodeData {
  comments: Comment[]
  isExpanded: boolean
}

// 分组节点数据
export interface GroupNodeData {
  label?: string
  childIds: string[]
}

// 节点数据联合类型
export type NodeData = 
  | ImageNodeData 
  | VideoNodeData 
  | RichTextNodeData 
  | CommentNodeData 
  | GroupNodeData

// 画布节点
export interface CanvasNode {
  id: string
  type: 'image' | 'video' | 'richtext' | 'comment' | 'group'
  position: { x: number; y: number }
  data: NodeData
  width?: number
  height?: number
  zIndex?: number
  parentId?: string
}

// 画布连线
export interface CanvasEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
  label?: string
  type: 'bezier'
}

// 视口
export interface Viewport {
  x: number
  y: number
  zoom: number
}

// 工具栏操作类型
export type ToolbarAction = 
  | 'copy' 
  | 'enlarge' 
  | 'download' 
  | 'comment' 
  | 'bringToFront' 
  | 'sendToBack' 
  | 'delete' 
  | 'crop'

// 主题类型
export type Theme = 'light' | 'dark' | 'system'

// 画布交互模式
export type CanvasMode = 'default' | 'comment'
