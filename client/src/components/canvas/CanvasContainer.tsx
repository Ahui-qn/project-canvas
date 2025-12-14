/**
 * CanvasContainer 组件
 * 
 * 画布容器组件，封装 React Flow 实例
 * - 集成 React Flow 作为画布引擎
 * - 配置无限画布、背景网格
 * - 实现深浅色主题背景切换
 * - 支持滚轮缩放（10%-400%）以光标为中心
 * - 支持空格+拖拽平移画布
 * - 支持拖拽上传图片和视频
 * - 上下文工具栏
 * - 节点连线功能
 * - 撤销/重做功能
 * 
 * 需求: 1.3, 1.4, 2.1, 2.2, 3.1, 4.1, 6.1, 6.2, 6.3, 6.4, 6.5, 8.1, 8.2, 8.3, 8.4, 8.5, 11.1, 11.2, 11.3, 11.4
 */

import { useCallback, useMemo, useState, useRef, useEffect, DragEvent, MouseEvent as ReactMouseEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  Controls,
  useReactFlow,
  addEdge,
  ConnectionLineType,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  type NodeChange,
  type EdgeChange,
  type Connection,
} from '@xyflow/react';
import { useTheme } from '../../hooks/useTheme';
import { useSpacePan } from '../../hooks/useSpacePan';
import { useImageUpload, SUPPORTED_IMAGE_TYPES } from '../../hooks/useImageUpload';
import { useVideoUpload, SUPPORTED_VIDEO_TYPES } from '../../hooks/useVideoUpload';
import { useToolbarActions } from '../../hooks/useToolbarActions';
import { SnapLines } from './SnapLines';
import { ContextToolbar } from '../toolbar/ContextToolbar';
import { StatusTagMenu } from '../ui/StatusTagMenu';
import { Lightbox } from '../ui/Lightbox';
import { ZOOM_MIN, ZOOM_MAX, GRID_SIZE, snapPositionToGrid } from '../../utils/canvas';
import { calculateToolbarPosition } from '../../utils/toolbar';
import { setStatusTag, getStatusTag, supportsStatusTag } from '../../utils/statusTag';
import { getNodeTypes, registerBuiltInNodes, NodeRegistry } from '../../registry';
import { ImageCropProvider } from '../nodes/ImageCropContext';
import { LabeledEdge } from '../edges/LabeledEdge';
import { createEdgeFromConnection, isValidConnection } from '../../utils/edge';
import type { ImageNodeData, CropArea, ToolbarAction, StatusTag, CanvasMode } from '../../types';
import { getCommentNodeData } from '../nodes/CommentNode';
import { createGroup, ungroupNodes, getGroupChildren, isGroupNode } from '../../utils/group';
import { useCanvasStore } from '../../store/canvasStore';

// 注册内置节点类型
registerBuiltInNodes();

// 自定义连线类型映射 - 需求 8.2
const edgeTypes = {
  labeled: LabeledEdge,
};

// 组件 Props 接口
export interface CanvasContainerProps {
  initialNodes?: Node[];
  initialEdges?: Edge[];
  onNodesChange?: (changes: NodeChange[]) => void;
  onEdgesChange?: (changes: EdgeChange[]) => void;
  onConnect?: (connection: Connection) => void;
}

// 生成唯一 ID
function generateId(): string {
  return `node-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * 画布容器组件
 */
export function CanvasContainer({
  initialNodes = [],
  initialEdges = [],
  onNodesChange: externalOnNodesChange,
  onEdgesChange: externalOnEdgesChange,
  onConnect: externalOnConnect,
}: CanvasContainerProps) {
  const { isDark } = useTheme();
  const { isSpacePressed } = useSpacePan();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  const { uploadImage, uploadState: imageUploadState } = useImageUpload();
  const { uploadVideo, uploadState: videoUploadState } = useVideoUpload();
  
  // 使用 Zustand store 管理节点和连线状态 - 需求 11.3
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);
  const setNodes = useCanvasStore((state) => state.setNodes);
  const setEdges = useCanvasStore((state) => state.setEdges);
  
  // 初始化节点和连线
  const isInitialized = useRef(false);
  useEffect(() => {
    if (!isInitialized.current && (initialNodes.length > 0 || initialEdges.length > 0)) {
      setNodes(initialNodes);
      setEdges(initialEdges);
      isInitialized.current = true;
    }
  }, [initialNodes, initialEdges, setNodes, setEdges]);
  
  // 处理节点变更的回调
  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((nds) => applyNodeChanges(changes, nds));
  }, [setNodes]);
  
  // 处理连线变更的回调
  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, [setEdges]);
  
  // 当前拖拽的节点 ID（用于显示对齐辅助线）
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  
  // 拖拽悬停状态
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Lightbox 状态 - 需求 6.5
  const [lightboxState, setLightboxState] = useState<{
    isOpen: boolean;
    src: string;
    type: 'image' | 'video';
  }>({ isOpen: false, src: '', type: 'image' });
  
  // 状态标签菜单状态 - 需求 7.1
  const [statusTagMenuState, setStatusTagMenuState] = useState<{
    visible: boolean;
    position: { x: number; y: number };
    nodeId: string | null;
  }>({ visible: false, position: { x: 0, y: 0 }, nodeId: null });
  
  // 画布交互模式 - 需求 9.1
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('default');
  
  // 获取节点类型映射
  const nodeTypes = useMemo(() => getNodeTypes(), []);
  
  // 打开 Lightbox 回调
  const handleOpenLightbox = useCallback((src: string, type: 'image' | 'video') => {
    setLightboxState({ isOpen: true, src, type });
  }, []);
  
  // 关闭 Lightbox 回调
  const handleCloseLightbox = useCallback(() => {
    setLightboxState(prev => ({ ...prev, isOpen: false }));
  }, []);
  
  // 处理节点右键菜单 - 需求 7.1
  const handleNodeContextMenu = useCallback((event: ReactMouseEvent, node: Node) => {
    event.preventDefault();
    event.stopPropagation();
    
    // 检查节点是否支持状态标签
    if (!supportsStatusTag(node.data)) {
      return;
    }
    
    setStatusTagMenuState({
      visible: true,
      position: { x: event.clientX, y: event.clientY },
      nodeId: node.id,
    });
  }, []);
  
  // 关闭状态标签菜单
  const handleCloseStatusTagMenu = useCallback(() => {
    setStatusTagMenuState(prev => ({ ...prev, visible: false, nodeId: null }));
  }, []);
  
  // 处理状态标签选择 - 需求 7.2, 7.3, 7.4
  const handleStatusTagSelect = useCallback((tag: StatusTag | null) => {
    const nodeId = statusTagMenuState.nodeId;
    if (!nodeId) return;
    
    setNodes(nds => nds.map(node => {
      if (node.id === nodeId && supportsStatusTag(node.data)) {
        const updatedData = setStatusTag(node.data, tag);
        return {
          ...node,
          data: updatedData as Record<string, unknown>,
        };
      }
      return node;
    }));
  }, [statusTagMenuState.nodeId, setNodes]);
  
  // 获取当前右键菜单节点的状态标签
  const currentNodeStatusTag = useMemo(() => {
    if (!statusTagMenuState.nodeId) return undefined;
    const node = nodes.find(n => n.id === statusTagMenuState.nodeId);
    if (!node || !supportsStatusTag(node.data)) return undefined;
    return getStatusTag(node.data);
  }, [statusTagMenuState.nodeId, nodes]);
  
  // 进入评论模式 - 需求 9.1
  const handleEnterCommentMode = useCallback(() => {
    setCanvasMode('comment');
  }, []);
  
  // 退出评论模式
  const handleExitCommentMode = useCallback(() => {
    setCanvasMode('default');
  }, []);
  
  // 工具栏操作 Hook - 需求 6.5
  const { handleAction: originalHandleAction } = useToolbarActions({
    nodes,
    setNodes,
    onOpenLightbox: handleOpenLightbox,
  });
  
  // 包装工具栏操作，处理评论按钮 - 需求 9.1
  const handleAction = useCallback((nodeId: string, action: ToolbarAction) => {
    if (action === 'comment') {
      // 点击评论按钮进入评论模式
      handleEnterCommentMode();
    } else {
      originalHandleAction(nodeId, action);
    }
  }, [originalHandleAction, handleEnterCommentMode]);
  
  // 获取选中的节点
  const selectedNode = useMemo(() => {
    return nodes.find(n => n.selected) || null;
  }, [nodes]);
  
  // 计算工具栏位置 - 需求 6.1
  const toolbarPosition = useMemo(() => {
    if (!selectedNode) return { x: 0, y: 0 };
    
    const nodeBounds = {
      x: selectedNode.position.x,
      y: selectedNode.position.y,
      width: selectedNode.measured?.width ?? selectedNode.width ?? 200,
      height: selectedNode.measured?.height ?? selectedNode.height ?? 100,
    };
    
    return calculateToolbarPosition(nodeBounds);
  }, [selectedNode]);
  
  // 获取选中节点的工具栏操作 - 需求 6.3, 6.4
  const toolbarActions = useMemo((): ToolbarAction[] => {
    if (!selectedNode || !selectedNode.type) return [];
    
    const entry = NodeRegistry.get(selectedNode.type);
    return entry?.toolbarActions ?? [];
  }, [selectedNode]);

  // 处理图片裁剪确认 - 需求 3.3, 3.4
  const handleCropConfirm = useCallback((nodeId: string, crop: CropArea) => {
    setNodes(nds => nds.map(node => {
      if (node.id === nodeId && node.type === 'image') {
        return {
          ...node,
          data: {
            ...node.data,
            crop,
          } as Record<string, unknown>,
        };
      }
      return node;
    }));
  }, [setNodes]);

  // 处理清除裁剪 - 需求 3.4
  const handleCropClear = useCallback((nodeId: string) => {
    setNodes(nds => nds.map(node => {
      if (node.id === nodeId && node.type === 'image') {
        const nodeData = node.data as unknown as ImageNodeData;
        const { crop: _, ...restData } = nodeData;
        return {
          ...node,
          data: restData as Record<string, unknown>,
        };
      }
      return node;
    }));
  }, [setNodes]);

  // 处理节点变更（包含网格吸附和拖拽状态追踪）
  const handleNodesChange: OnNodesChange = useCallback(
    (changes: NodeChange[]) => {
      // 追踪拖拽状态以显示对齐辅助线
      for (const change of changes) {
        if (change.type === 'position') {
          if (change.dragging) {
            setDraggingNodeId(change.id);
          } else if (draggingNodeId === change.id) {
            setDraggingNodeId(null);
          }
        }
      }
      
      // 对位置变更应用网格吸附
      const snappedChanges = changes.map((change) => {
        if (change.type === 'position' && change.position) {
          return {
            ...change,
            position: snapPositionToGrid(change.position, GRID_SIZE),
          };
        }
        return change;
      });
      
      onNodesChange(snappedChanges);
      externalOnNodesChange?.(snappedChanges);
    },
    [onNodesChange, externalOnNodesChange, draggingNodeId]
  );

  // 处理连线变更
  const handleEdgesChange: OnEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      onEdgesChange(changes);
      externalOnEdgesChange?.(changes);
    },
    [onEdgesChange, externalOnEdgesChange]
  );

  // 处理新连接 - 需求 8.1, 8.2
  const handleConnect: OnConnect = useCallback(
    (connection: Connection) => {
      // 验证连线是否有效
      if (!isValidConnection(connection, edges)) {
        return;
      }
      
      // 创建新连线
      const newEdge = createEdgeFromConnection(connection);
      if (newEdge) {
        setEdges(eds => addEdge(newEdge, eds));
      }
      
      externalOnConnect?.(connection);
    },
    [edges, setEdges, externalOnConnect]
  );
  
  // 处理键盘事件 - 需求 8.5: 选中连线按删除键移除
  const handleKeyDown = useCallback((event: ReactKeyboardEvent) => {
    // 检查是否按下删除键（Delete 或 Backspace）
    if (event.key === 'Delete' || event.key === 'Backspace') {
      // 获取选中的连线
      const selectedEdges = edges.filter(edge => edge.selected);
      
      if (selectedEdges.length > 0) {
        // 删除选中的连线
        const selectedEdgeIds = new Set(selectedEdges.map(e => e.id));
        setEdges(eds => eds.filter(edge => !selectedEdgeIds.has(edge.id)));
      }
    }
  }, [edges, setEdges]);
  
  // 创建分组 - 需求 10.1, 10.2
  const handleCreateGroup = useCallback(() => {
    const selectedNodes = nodes.filter(n => n.selected);
    
    if (selectedNodes.length < 2) {
      console.warn('至少需要选择 2 个节点才能创建分组');
      return;
    }
    
    const result = createGroup(selectedNodes);
    if (!result) {
      console.warn('无法创建分组：选中的节点不符合条件');
      return;
    }
    
    const { groupNode, updatedNodes } = result;
    
    // 更新节点状态
    setNodes(nds => {
      // 移除原来的选中节点
      const remainingNodes = nds.filter(n => !selectedNodes.some(sn => sn.id === n.id));
      // 添加分组节点和更新后的子节点
      return [...remainingNodes, groupNode, ...updatedNodes];
    });
  }, [nodes, setNodes]);
  
  // 解散分组 - 需求 10.5
  const handleUngroupNodes = useCallback(() => {
    const selectedNodes = nodes.filter(n => n.selected);
    
    // 找到选中的分组节点
    const selectedGroups = selectedNodes.filter(n => isGroupNode(n));
    
    if (selectedGroups.length === 0) {
      console.warn('没有选中分组节点');
      return;
    }
    
    setNodes(nds => {
      let updatedNodes = [...nds];
      
      for (const groupNode of selectedGroups) {
        // 获取分组的子节点
        const childNodes = getGroupChildren(groupNode.id, updatedNodes);
        
        // 解散分组，恢复子节点为独立节点
        const restoredNodes = ungroupNodes(groupNode, childNodes);
        
        // 移除分组节点和原来的子节点
        updatedNodes = updatedNodes.filter(
          n => n.id !== groupNode.id && !childNodes.some(cn => cn.id === n.id)
        );
        
        // 添加恢复后的独立节点
        updatedNodes = [...updatedNodes, ...restoredNodes];
      }
      
      return updatedNodes;
    });
  }, [nodes, setNodes]);
  
  // 添加全局键盘事件监听 - 需求 8.5, 9.1, 10.2, 10.5
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      // 检查焦点是否在输入框中，如果是则不处理快捷键
      const activeElement = document.activeElement;
      const isInputFocused = activeElement?.tagName === 'INPUT' || 
                            activeElement?.tagName === 'TEXTAREA' ||
                            (activeElement as HTMLElement)?.isContentEditable;
      
      // ESC 键退出评论模式 - 需求 9.1
      if (event.key === 'Escape' && canvasMode === 'comment') {
        handleExitCommentMode();
        return;
      }
      
      // Ctrl+G 创建分组 - 需求 10.2
      if ((event.ctrlKey || event.metaKey) && event.key === 'g' && !event.shiftKey) {
        if (!isInputFocused) {
          event.preventDefault();
          handleCreateGroup();
          return;
        }
      }
      
      // Ctrl+Shift+G 解散分组 - 需求 10.5
      if ((event.ctrlKey || event.metaKey) && event.key === 'G' && event.shiftKey) {
        if (!isInputFocused) {
          event.preventDefault();
          handleUngroupNodes();
          return;
        }
      }
      
      // 检查是否按下删除键
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (isInputFocused) {
          return;
        }
        
        // 获取选中的连线
        const selectedEdges = edges.filter(edge => edge.selected);
        
        if (selectedEdges.length > 0) {
          event.preventDefault();
          // 删除选中的连线
          const selectedEdgeIds = new Set(selectedEdges.map(e => e.id));
          setEdges(eds => eds.filter(edge => !selectedEdgeIds.has(edge.id)));
        }
      }
    };
    
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [edges, setEdges, canvasMode, handleExitCommentMode, handleCreateGroup, handleUngroupNodes]);

  // 小地图节点颜色
  const miniMapNodeColor = useCallback(
    () => (isDark ? '#60a5fa' : '#3b82f6'),
    [isDark]
  );

  // 默认视口配置
  const defaultViewport = useMemo(
    () => ({ x: 0, y: 0, zoom: 1 }),
    []
  );

  // 适配选项
  const proOptions = useMemo(
    () => ({ hideAttribution: true }),
    []
  );

  // 处理拖拽进入
  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    
    // 检查是否有图片或视频文件
    const hasMediaFile = Array.from(event.dataTransfer.items).some(
      item => item.kind === 'file' && (
        SUPPORTED_IMAGE_TYPES.includes(item.type) ||
        SUPPORTED_VIDEO_TYPES.includes(item.type)
      )
    );
    
    if (hasMediaFile) {
      setIsDragOver(true);
    }
  }, []);

  // 处理拖拽离开
  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  // 处理文件拖放 - 需求 3.1, 4.1
  const handleDrop = useCallback(async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);

    const files = Array.from(event.dataTransfer.files);
    const imageFiles = files.filter(file => SUPPORTED_IMAGE_TYPES.includes(file.type));
    const videoFiles = files.filter(file => SUPPORTED_VIDEO_TYPES.includes(file.type));

    if (imageFiles.length === 0 && videoFiles.length === 0) {
      return;
    }

    // 获取拖放位置（转换为画布坐标）
    const dropPosition = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    let nodeIndex = 0;

    // 上传并创建图片节点
    for (const file of imageFiles) {
      const result = await uploadImage(file);

      if (result.success && result.url) {
        // 创建图片节点
        const newNode: Node = {
          id: generateId(),
          type: 'image',
          position: snapPositionToGrid({
            x: dropPosition.x + nodeIndex * 20, // 多个文件时错开位置
            y: dropPosition.y + nodeIndex * 20,
          }, GRID_SIZE),
          data: {
            src: result.url,
            alt: file.name,
          } as Record<string, unknown>,
        };

        setNodes(nds => [...nds, newNode]);
        nodeIndex++;
      } else {
        // 显示错误提示（后续可以添加 Toast 组件）
        console.error('图片上传失败:', result.error);
      }
    }

    // 上传并创建视频节点 - 需求 4.1
    for (const file of videoFiles) {
      const result = await uploadVideo(file);

      if (result.success && result.url) {
        // 创建视频节点
        const newNode: Node = {
          id: generateId(),
          type: 'video',
          position: snapPositionToGrid({
            x: dropPosition.x + nodeIndex * 20,
            y: dropPosition.y + nodeIndex * 20,
          }, GRID_SIZE),
          data: {
            src: result.url,
            isPlaying: false,
            isMuted: true, // 默认静音
          } as Record<string, unknown>,
        };

        setNodes(nds => [...nds, newNode]);
        nodeIndex++;
      } else {
        console.error('视频上传失败:', result.error);
      }
    }
  }, [screenToFlowPosition, uploadImage, uploadVideo, setNodes]);

  // 双击画布创建富文本节点 - 需求 5.1
  const handleDoubleClick = useCallback((event: ReactMouseEvent) => {
    // 检查是否点击在画布空白区域（不是节点上）
    const target = event.target as HTMLElement;
    const isCanvasPane = target.classList.contains('react-flow__pane');
    
    if (!isCanvasPane) {
      return;
    }

    // 获取双击位置（转换为画布坐标）
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    // 创建富文本节点
    const newNode: Node = {
      id: generateId(),
      type: 'richtext',
      position: snapPositionToGrid(position, GRID_SIZE),
      data: {
        content: '',
        backgroundColor: 'transparent',
      } as Record<string, unknown>,
    };

    setNodes(nds => [...nds, newNode]);
  }, [screenToFlowPosition, setNodes]);
  
  // 点击画布创建评论点 - 需求 9.2
  const handleCanvasClick = useCallback((event: ReactMouseEvent) => {
    // 只在评论模式下处理
    if (canvasMode !== 'comment') {
      return;
    }
    
    // 检查是否点击在画布空白区域
    const target = event.target as HTMLElement;
    const isCanvasPane = target.classList.contains('react-flow__pane');
    
    if (!isCanvasPane) {
      return;
    }
    
    // 获取点击位置（转换为画布坐标）
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    
    // 创建评论节点
    const newNode: Node = {
      id: generateId(),
      type: 'comment',
      position: snapPositionToGrid(position, GRID_SIZE),
      data: getCommentNodeData() as unknown as Record<string, unknown>,
    };
    
    setNodes(nds => [...nds, newNode]);
    
    // 创建评论后退出评论模式
    handleExitCommentMode();
  }, [canvasMode, screenToFlowPosition, setNodes, handleExitCommentMode]);

  return (
    <div 
      ref={reactFlowWrapper}
      className={`
        w-full h-full 
        ${isDragOver ? 'ring-2 ring-accent ring-inset' : ''}
        ${canvasMode === 'comment' ? 'cursor-pin' : ''}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* 上传状态指示器 */}
      {(imageUploadState.isUploading || videoUploadState.isUploading) && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 glass rounded-full px-4 py-2 flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-text">
            {videoUploadState.isUploading ? '视频上传中...' : '图片上传中...'}
          </span>
        </div>
      )}

      {/* 拖拽提示 */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-accent/10 pointer-events-none">
          <div className="glass rounded-xl px-8 py-6 text-center">
            <svg className="w-12 h-12 mx-auto mb-2 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
            </svg>
            <p className="text-text font-medium">释放以添加图片或视频</p>
          </div>
        </div>
      )}
      
      {/* 评论模式提示 - 需求 9.1 */}
      {canvasMode === 'comment' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 glass rounded-full px-4 py-2 flex items-center gap-2">
          <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="currentColor">
            <path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z" />
          </svg>
          <span className="text-sm text-text">点击画布添加评论</span>
          <button
            onClick={handleExitCommentMode}
            className="ml-2 p-1 rounded-full hover:bg-surface-hover text-text-muted hover:text-text transition-colors"
            title="退出评论模式 (ESC)"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <ImageCropProvider onCropConfirm={handleCropConfirm} onCropClear={handleCropClear}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={handleConnect}
          onDoubleClick={handleDoubleClick}
          onClick={handleCanvasClick}
          onNodeContextMenu={handleNodeContextMenu}
          onKeyDown={handleKeyDown}
          // 缩放配置 - 需求 2.1: 10% 到 400%
          minZoom={ZOOM_MIN}
          maxZoom={ZOOM_MAX}
          // 无限画布
          fitView={false}
          defaultViewport={defaultViewport}
          // 交互配置 - 需求 2.1, 2.2
          // 滚轮缩放以光标为中心（React Flow 默认行为）
          panOnScroll={false}
          // 空格+拖拽平移：当空格键按下时启用拖拽平移，否则只能通过选择框选择
          panOnDrag={isSpacePressed ? true : [1, 2]}
          zoomOnScroll={true}
          zoomOnPinch={true}
          zoomOnDoubleClick={false}
          // 网格吸附
          snapToGrid={true}
          snapGrid={[GRID_SIZE, GRID_SIZE]}
          // 选择配置
          selectNodesOnDrag={false}
          selectionOnDrag={true}
          // 连线配置 - 需求 8.1, 8.2
          defaultEdgeOptions={{
            type: 'labeled',
            animated: false,
          }}
          connectionLineType={ConnectionLineType.Bezier}
          // 其他配置
          proOptions={proOptions}
          className="bg-canvas-bg"
        >
          {/* 背景网格 - 需求 1.3, 1.4 */}
          <Background
            variant={BackgroundVariant.Dots}
            gap={16}
            size={1}
            color={isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}
            className="!bg-canvas-bg"
          />
          
          {/* 小地图 - 需求 2.4, 2.5 */}
          <MiniMap
            nodeColor={miniMapNodeColor}
            maskColor={isDark ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.8)'}
            className="!bg-surface !border !border-border !rounded-lg !shadow-lg"
            position="bottom-right"
            pannable
            zoomable
          />
          
          {/* 缩放控制 */}
          <Controls
            showZoom={true}
            showFitView={true}
            showInteractive={false}
            className="!bg-surface !border !border-border !rounded-lg !shadow-lg"
            position="bottom-left"
          />
          
          {/* 对齐辅助线 - 需求 2.3 */}
          <SnapLines draggingNodeId={draggingNodeId} />
          
          {/* 上下文工具栏 - 需求 6.1, 6.2, 6.3, 6.4, 6.5 */}
          <ContextToolbar
            visible={!!selectedNode && !draggingNodeId}
            position={toolbarPosition}
            actions={toolbarActions}
            onAction={(action) => selectedNode && handleAction(selectedNode.id, action)}
          />
        </ReactFlow>
      </ImageCropProvider>
      
      {/* Lightbox 模态框 - 需求 6.5 */}
      <Lightbox
        isOpen={lightboxState.isOpen}
        src={lightboxState.src}
        type={lightboxState.type}
        onClose={handleCloseLightbox}
      />
      
      {/* 状态标签右键菜单 - 需求 7.1 */}
      <StatusTagMenu
        visible={statusTagMenuState.visible}
        position={statusTagMenuState.position}
        currentTag={currentNodeStatusTag}
        onSelect={handleStatusTagSelect}
        onClose={handleCloseStatusTagMenu}
      />
    </div>
  );
}

export default CanvasContainer;
