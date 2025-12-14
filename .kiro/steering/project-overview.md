# Project Canvas 项目概述

## 项目简介
Project Canvas 是一个本地优先的无限画布项目管理工具，使用 React Flow 作为画布引擎。

## 技术栈
- **前端**: React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **后端**: Node.js + Express
- **测试**: Vitest + fast-check (属性测试)
- **画布引擎**: React Flow (@xyflow/react)

## 项目结构
```
client/           # 前端应用
  src/
    components/   # UI 组件 (canvas/, nodes/, toolbar/, ui/)
    hooks/        # 自定义 Hooks
    registry/     # 节点注册系统
    utils/        # 工具函数
    types/        # TypeScript 类型定义
server/           # 后端服务
  src/
    routes/       # API 路由
    services/     # 业务逻辑
```

## Spec 文档位置
- 需求文档: `.kiro/specs/project-canvas/requirements.md`
- 设计文档: `.kiro/specs/project-canvas/design.md`
- 任务列表: `.kiro/specs/project-canvas/tasks.md`

## 开发命令
```bash
# 前端
cd client && npm run dev    # 启动开发服务器
cd client && npm run test -- --run  # 运行测试

# 后端
cd server && npm run dev    # 启动后端服务
```

## 当前进度
查看 `.kiro/specs/project-canvas/tasks.md` 了解已完成和待完成的任务。
