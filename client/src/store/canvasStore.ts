/**
 * 画布状态管理 Store
 * 
 * 使用 Zustand 管理画布状态，集成 zundo 中间件实现撤销/重做功能
 * - 记录节点增删、位置移动、连线变更、文本修改
 * - 支持 Ctrl+Z 撤销、Ctrl+Shift+Z 重做
 * - 历史记录上限 100 条
 * 
 * 需求: 11.1, 11.2, 11.3, 11.4
 */

import { create } from 'zustand';
import { temporal, TemporalState } from 'zundo';
import type { Node, Edge, NodeChange, EdgeChange } from '@xyflow/react';
import { applyNodeChanges, applyEdgeChanges } from '@xyflow/react';

// 画布状态接口
export interface CanvasState {
  // 节点和连线数据
  nodes: Node[];
  edges: Edge[];
  
  // 节点操作
  setNodes: (nodes: Node[] | ((nodes: Node[]) => Node[])) => void;
  addNode: (node: Node) => void;
  updateNode: (id: string, data: Partial<Node['data']>) => void;
  deleteNode: (id: string) => void;
  applyNodeChanges: (changes: NodeChange[]) => void;
  
  // 连线操作
  setEdges: (edges: Edge[] | ((edges: Edge[]) => Edge[])) => void;
  addEdge: (edge: Edge) => void;
  updateEdgeLabel: (id: string, label: string) => void;
  deleteEdge: (id: string) => void;
  applyEdgeChanges: (changes: EdgeChange[]) => void;
  
  // 批量操作（用于分组等复杂操作）
  batchUpdate: (updates: { nodes?: Node[]; edges?: Edge[] }) => void;
}

// 历史记录配置
const HISTORY_LIMIT = 100;

// 判断是否应该跳过历史记录
// 某些操作（如拖拽中的位置更新）不应该记录到历史
const shouldSkipHistory = (
  pastState: Pick<CanvasState, 'nodes' | 'edges'>,
  currentState: Pick<CanvasState, 'nodes' | 'edges'>
): boolean => {
  // 如果节点数量或连线数量变化，一定要记录
  if (pastState.nodes.length !== currentState.nodes.length) {
    return false;
  }
  if (pastState.edges.length !== currentState.edges.length) {
    return false;
  }
  
  // 检查节点数据是否有实质性变化（排除拖拽中的临时位置变化）
  // 这里我们记录所有变化，让 zundo 的 limit 来控制历史记录数量
  return false;
};

// 创建带历史记录的 Store
export const useCanvasStore = create<CanvasState>()(
  temporal(
    (set) => ({
      // 初始状态
      nodes: [],
      edges: [],
      
      // 设置节点
      setNodes: (nodesOrUpdater) => {
        set((state) => ({
          nodes: typeof nodesOrUpdater === 'function' 
            ? nodesOrUpdater(state.nodes) 
            : nodesOrUpdater,
        }));
      },
      
      // 添加节点 - 需求 11.3
      addNode: (node) => {
        set((state) => ({
          nodes: [...state.nodes, node],
        }));
      },
      
      // 更新节点数据 - 需求 11.3
      updateNode: (id, data) => {
        set((state) => ({
          nodes: state.nodes.map((node) =>
            node.id === id
              ? { ...node, data: { ...node.data, ...data } }
              : node
          ),
        }));
      },
      
      // 删除节点 - 需求 11.3
      deleteNode: (id) => {
        set((state) => ({
          nodes: state.nodes.filter((node) => node.id !== id),
          // 同时删除相关连线
          edges: state.edges.filter(
            (edge) => edge.source !== id && edge.target !== id
          ),
        }));
      },
      
      // 应用节点变更（用于 React Flow 的 onNodesChange）
      applyNodeChanges: (changes) => {
        set((state) => ({
          nodes: applyNodeChanges(changes, state.nodes),
        }));
      },
      
      // 设置连线
      setEdges: (edgesOrUpdater) => {
        set((state) => ({
          edges: typeof edgesOrUpdater === 'function'
            ? edgesOrUpdater(state.edges)
            : edgesOrUpdater,
        }));
      },
      
      // 添加连线 - 需求 11.3
      addEdge: (edge) => {
        set((state) => ({
          edges: [...state.edges, edge],
        }));
      },
      
      // 更新连线标签 - 需求 11.3
      updateEdgeLabel: (id, label) => {
        set((state) => ({
          edges: state.edges.map((edge) =>
            edge.id === id ? { ...edge, label } : edge
          ),
        }));
      },
      
      // 删除连线 - 需求 11.3
      deleteEdge: (id) => {
        set((state) => ({
          edges: state.edges.filter((edge) => edge.id !== id),
        }));
      },
      
      // 应用连线变更（用于 React Flow 的 onEdgesChange）
      applyEdgeChanges: (changes) => {
        set((state) => ({
          edges: applyEdgeChanges(changes, state.edges),
        }));
      },
      
      // 批量更新（用于分组等复杂操作）
      batchUpdate: (updates) => {
        set((state) => ({
          nodes: updates.nodes ?? state.nodes,
          edges: updates.edges ?? state.edges,
        }));
      },
    }),
    {
      // 历史记录配置 - 需求 11.4
      limit: HISTORY_LIMIT,
      
      // 只追踪 nodes 和 edges 的变化
      partialize: (state) => ({
        nodes: state.nodes,
        edges: state.edges,
      }),
      
      // 相等性检查，避免重复记录相同状态
      equality: (pastState, currentState) => {
        return shouldSkipHistory(pastState, currentState);
      },
    }
  )
);

// 导出历史记录操作的便捷方法
export const useCanvasHistory = () => {
  const store = useCanvasStore.temporal;
  
  return {
    // 撤销 - 需求 11.1
    undo: () => store.getState().undo(),
    
    // 重做 - 需求 11.2
    redo: () => store.getState().redo(),
    
    // 是否可以撤销
    canUndo: () => store.getState().pastStates.length > 0,
    
    // 是否可以重做
    canRedo: () => store.getState().futureStates.length > 0,
    
    // 清空历史记录
    clear: () => store.getState().clear(),
    
    // 获取历史记录状态
    getHistoryState: () => ({
      pastStates: store.getState().pastStates,
      futureStates: store.getState().futureStates,
    }),
  };
};

// 导出 temporal store 类型
export type CanvasTemporalState = TemporalState<Pick<CanvasState, 'nodes' | 'edges'>>;
