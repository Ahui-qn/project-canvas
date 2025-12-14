# 设计文档

## 概述

Project Canvas 是一个基于 React 18 + TypeScript 的本地优先无限画布应用。前端采用 Vite 构建，使用 React Flow 作为画布引擎，Zustand 管理状态（含撤销/重做中间件），Tailwind CSS 实现 Design Token 主题系统。后端使用 Node.js + Express 处理文件上传和 JSON 持久化。

## 架构

```mermaid
graph TB
    subgraph Frontend["前端 (React + Vite)"]
        UI[UI 组件层]
        Canvas[React Flow 画布]
        Store[Zustand Store]
        Theme[主题系统]
    end
    
    subgraph Backend["后端 (Node.js + Express)"]
        API[REST API]
        FileHandler[文件处理器]
        Persistence[JSON 持久化]
    end
    
    subgraph Storage["本地存储"]
        JSON[(db.json)]
        Images[(uploads/images)]
        Videos[(uploads/videos)]
    end
    
    UI --> Canvas
    UI --> Store
    Canvas --> Store
    Theme --> UI
    
    Store <--> API
    API --> FileHandler
    API --> Persistence
    FileHandler --> Images
    FileHandler --> Videos
    Persistence --> JSON
```

### 目录结构

```
project-canvas/
├── client/                    # 前端应用
│   ├── src/
│   │   ├── components/        # UI 组件
│   │   │   ├── canvas/        # 画布相关组件
│   │   │   ├── nodes/         # 节点组件
│   │   │   ├── toolbar/       # 工具栏组件
│   │   │   └── ui/            # 通用 UI 组件
│   │   ├── hooks/             # 自定义 Hooks
│   │   ├── store/             # Zustand 状态管理
│   │   ├── registry/          # 节点注册系统
│   │   ├── types/             # TypeScript 类型定义
│   │   ├── utils/             # 工具函数
│   │   └── styles/            # 全局样式和主题
│   ├── index.html
│   └── vite.config.ts
├── server/                    # 后端服务
│   ├── src/
│   │   ├── routes/            # API 路由
│   │   ├── services/          # 业务逻辑
│   │   └── index.ts           # 入口文件
│   └── uploads/               # 文件存储
│       ├── images/
│       └── videos/
└── package.json
```

## 组件与接口

### 核心组件

#### 1. CanvasContainer
画布容器组件，封装 React Flow 实例。

```typescript
interface CanvasContainerProps {
  initialNodes: CanvasNode[];
  initialEdges: CanvasEdge[];
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
}
```

#### 2. ContextToolbar
上下文悬浮工具栏，选中节点时显示。

```typescript
interface ContextToolbarProps {
  selectedNode: CanvasNode | null;
  position: { x: number; y: number };
  onAction: (action: ToolbarAction) => void;
}

type ToolbarAction = 
  | 'copy' | 'enlarge' | 'download' | 'comment' 
  | 'bringToFront' | 'sendToBack' | 'delete' | 'crop';
```

#### 3. NodeRegistry
节点注册系统，支持动态扩展节点类型。

```typescript
interface NodeRegistryEntry {
  type: string;
  component: React.ComponentType<NodeProps>;
  toolbarActions: ToolbarAction[];
  serialize: (node: CanvasNode) => SerializedNode;
  deserialize: (data: SerializedNode) => CanvasNode;
}

interface NodeRegistry {
  register(entry: NodeRegistryEntry): void;
  get(type: string): NodeRegistryEntry | undefined;
  getAll(): NodeRegistryEntry[];
}
```

### 节点组件

#### ImageNode
```typescript
interface ImageNodeData {
  src: string;
  alt?: string;
  crop?: CropArea;
  statusTag?: StatusTag;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}
```

#### VideoNode
```typescript
interface VideoNodeData {
  src: string;
  thumbnail?: string;
  isPlaying: boolean;
  isMuted: boolean;
  statusTag?: StatusTag;
}
```

#### RichTextNode
```typescript
interface RichTextNodeData {
  content: string;           // Markdown/HTML 内容
  backgroundColor?: string;  // 便利贴背景色
  statusTag?: StatusTag;
}
```

### 状态管理接口

```typescript
interface CanvasStore {
  // 状态
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  selectedNodeIds: string[];
  viewport: Viewport;
  theme: 'light' | 'dark' | 'system';
  
  // 节点操作
  addNode: (node: CanvasNode) => void;
  updateNode: (id: string, data: Partial<NodeData>) => void;
  deleteNode: (id: string) => void;
  
  // 连线操作
  addEdge: (edge: CanvasEdge) => void;
  updateEdgeLabel: (id: string, label: string) => void;
  deleteEdge: (id: string) => void;
  
  // 分组操作
  createGroup: (nodeIds: string[]) => void;
  ungroup: (groupId: string) => void;
  
  // 历史操作
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  
  // 持久化
  save: () => Promise<void>;
  load: () => Promise<void>;
}
```

### 后端 API 接口

#### 文件上传
```typescript
// POST /api/upload
interface UploadRequest {
  file: File;
  type: 'image' | 'video';
}

interface UploadResponse {
  success: boolean;
  url: string;
  filename: string;
  size: number;
}
```

#### 画布数据
```typescript
// GET /api/canvas
interface CanvasDataResponse {
  nodes: SerializedNode[];
  edges: SerializedEdge[];
  viewport: Viewport;
}

// POST /api/canvas
interface SaveCanvasRequest {
  nodes: SerializedNode[];
  edges: SerializedEdge[];
  viewport: Viewport;
}
```

## 数据模型

### 节点数据结构
```typescript
interface CanvasNode {
  id: string;
  type: 'image' | 'video' | 'richtext' | 'comment' | 'group';
  position: { x: number; y: number };
  data: ImageNodeData | VideoNodeData | RichTextNodeData | CommentNodeData | GroupNodeData;
  width?: number;
  height?: number;
  zIndex?: number;
  parentId?: string;  // 用于分组
}

type StatusTag = 'high-priority' | 'in-progress' | 'completed';
```

### 连线数据结构
```typescript
interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  type: 'bezier';
}
```

### 批注数据结构
```typescript
interface CommentNodeData {
  comments: Comment[];
  isExpanded: boolean;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
}
```

### 历史记录数据结构
```typescript
interface HistoryEntry {
  type: 'node-add' | 'node-update' | 'node-delete' | 
        'edge-add' | 'edge-update' | 'edge-delete' |
        'group-create' | 'group-ungroup';
  timestamp: number;
  before: Partial<CanvasState>;
  after: Partial<CanvasState>;
}
```

### 持久化数据格式 (db.json)
```typescript
interface PersistedData {
  version: string;
  lastModified: string;
  canvas: {
    nodes: SerializedNode[];
    edges: SerializedEdge[];
    viewport: Viewport;
  };
  settings: {
    theme: 'light' | 'dark' | 'system';
  };
}
```



## 正确性属性

*属性是一种应该在系统所有有效执行中保持为真的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### Property 1: 缩放范围约束
*对于任意* 缩放操作序列，画布缩放值应始终保持在 10% 到 400% 的范围内。
**验证: 需求 2.1**

### Property 2: 网格吸附对齐
*对于任意* 节点拖拽操作，当吸附功能启用时，节点最终位置的 x 和 y 坐标应为 8 的整数倍。
**验证: 需求 2.3**

### Property 3: 文件大小验证
*对于任意* 图片上传请求，当文件大小超过 20MB 时，系统应拒绝上传并返回错误；当文件大小不超过 20MB 时，上传应成功。
**验证: 需求 3.1, 3.2**

### Property 4: 裁剪参数持久化
*对于任意* 图片裁剪操作，保存后重新加载节点，裁剪参数（x, y, width, height）应与保存前完全一致。
**验证: 需求 3.4**

### Property 5: 工具栏位置计算
*对于任意* 被选中的节点，上下文工具栏的 y 坐标应等于节点顶部 y 坐标减去 12 像素，x 坐标应使工具栏水平居中于节点。
**验证: 需求 3.5, 4.5, 5.5, 6.1**

### Property 6: 节点类型工具栏按钮
*对于任意* 节点类型，工具栏应包含该类型注册的所有按钮；图片节点应额外包含裁剪按钮。
**验证: 需求 6.4**

### Property 7: 状态标签一致性
*对于任意* 节点状态标签变更，变更后立即读取该节点的状态标签应返回刚设置的值。
**验证: 需求 7.2, 7.3, 7.4**

### Property 8: 连线端点跟随
*对于任意* 已连接的节点移动操作，连线的源端点应始终位于源节点边缘，目标端点应始终位于目标节点边缘。
**验证: 需求 8.4**

### Property 9: 连线删除完整性
*对于任意* 连线删除操作，删除后查询该连线 ID 应返回空结果，且不影响其他连线。
**验证: 需求 8.5**

### Property 10: 评论位置持久化
*对于任意* 画布位置创建的评论点，保存后重新加载，评论点的位置坐标应与创建时一致。
**验证: 需求 9.2, 9.4**

### Property 11: 分组移动一致性
*对于任意* 分组拖拽操作，组内所有节点的相对位置（彼此之间的距离和方向）应保持不变。
**验证: 需求 10.3**

### Property 12: 分组解散完整性
*对于任意* 分组解散操作，解散后原组内的所有节点应独立存在，位置保持不变，且组容器应被移除。
**验证: 需求 10.5**

### Property 13: 撤销重做往返
*对于任意* 可撤销操作，执行撤销后再执行重做，画布状态应与操作前完全一致。
**验证: 需求 11.1, 11.2**

### Property 14: 历史记录完整性
*对于任意* 节点增删、位置移动、连线变更或文本修改操作，该操作应被记录到历史栈中。
**验证: 需求 11.3**

### Property 15: 搜索结果准确性
*对于任意* 搜索关键词，返回的结果集应包含且仅包含内容中含有该关键词的文本节点和批注。
**验证: 需求 12.2, 12.3**

### Property 16: 画布数据往返一致性
*对于任意* 有效的画布状态（节点、连线、视口），序列化后再反序列化应产生等价的画布状态。
**验证: 需求 13.2, 13.3, 14.4**

### Property 17: 文件存储路径分类
*对于任意* 文件上传，图片文件应存储在 `/uploads/images` 目录，视频文件应存储在 `/uploads/videos` 目录。
**验证: 需求 13.4**

### Property 18: 节点注册表扩展性
*对于任意* 通过 NodeRegistry.register() 注册的新节点类型，该类型应可通过 NodeRegistry.get() 获取，且渲染时应使用注册的组件。
**验证: 需求 14.2, 14.3**

### Property 19: 主题切换持久化
*对于任意* 主题切换操作，切换后刷新页面，应用的主题应与切换后的主题一致。
**验证: 需求 1.2**

### Property 20: 静音状态切换
*对于任意* 视频节点，连续两次点击静音按钮后，静音状态应恢复到初始状态（幂等性）。
**验证: 需求 4.4**

## 错误处理

### 文件上传错误
| 错误场景 | 错误码 | 处理方式 |
|---------|--------|---------|
| 文件超过大小限制 | FILE_TOO_LARGE | 显示 Toast 提示，拒绝上传 |
| 不支持的文件类型 | UNSUPPORTED_TYPE | 显示 Toast 提示，拒绝上传 |
| 服务器存储失败 | STORAGE_ERROR | 显示错误对话框，提供重试选项 |
| 网络连接失败 | NETWORK_ERROR | 显示离线提示，缓存到本地队列 |

### 数据持久化错误
| 错误场景 | 错误码 | 处理方式 |
|---------|--------|---------|
| JSON 解析失败 | PARSE_ERROR | 尝试从备份恢复，失败则重置为空画布 |
| 文件写入失败 | WRITE_ERROR | 保留内存状态，定时重试 |
| 数据版本不兼容 | VERSION_MISMATCH | 执行数据迁移脚本 |

### 画布操作错误
| 错误场景 | 错误码 | 处理方式 |
|---------|--------|---------|
| 节点 ID 冲突 | DUPLICATE_ID | 自动生成新 ID |
| 连线目标不存在 | INVALID_TARGET | 取消连线操作，显示提示 |
| 历史记录损坏 | HISTORY_CORRUPT | 清空历史栈，从当前状态重新开始 |

## 测试策略

### 单元测试
使用 Vitest 进行单元测试，覆盖以下模块：
- **工具函数**: 位置计算、坐标转换、ID 生成
- **数据验证**: 节点数据校验、文件类型检查
- **状态操作**: Zustand store 的各个 action
- **序列化**: JSON 序列化/反序列化逻辑

### 属性测试
使用 **fast-check** 库进行属性测试，每个属性测试运行至少 100 次迭代。

属性测试覆盖：
- 缩放范围约束 (Property 1)
- 网格吸附对齐 (Property 2)
- 文件大小验证 (Property 3)
- 裁剪参数持久化 (Property 4)
- 工具栏位置计算 (Property 5)
- 状态标签一致性 (Property 7)
- 连线端点跟随 (Property 8)
- 分组移动一致性 (Property 11)
- 撤销重做往返 (Property 13)
- 搜索结果准确性 (Property 15)
- 画布数据往返一致性 (Property 16)
- 节点注册表扩展性 (Property 18)

### 集成测试
使用 Playwright 进行端到端测试：
- 完整的用户工作流（创建节点、连线、保存、加载）
- 主题切换和持久化
- 文件上传流程
- 键盘快捷键功能

### 测试标注格式
每个属性测试必须使用以下格式标注：
```typescript
// **Feature: project-canvas, Property {number}: {property_text}**
// **Validates: Requirements X.Y**
```
