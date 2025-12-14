# 需求文档

## 简介

Project Canvas 是一个本地优先（Local-first）的无限画布项目管理工具。用户可以在无边界画布上，通过可视化方式（多媒体内容 + 逻辑连线）管理项目。系统采用 Tapnow 风格的胶囊悬浮 UI，支持黑白主题切换，并为未来 AI 功能集成预留扩展接口。

## 术语表

- **Canvas（画布）**: 无限可缩放的工作区域，用于放置和组织节点
- **Node（节点）**: 画布上的基本元素，包括图片、视频、富文本等类型
- **Edge（连线）**: 连接两个节点的贝塞尔曲线，表示逻辑关系
- **Context Toolbar（上下文工具栏）**: 选中节点时悬浮显示的胶囊形操作菜单
- **Pin Comment（定点批注）**: 画布上任意位置的评论标记点
- **Status Tag（状态标签）**: 附加在节点上的状态指示器（高优、完成、进行中）
- **Glassmorphism（玻璃拟态）**: 具有背景模糊和半透明效果的 UI 风格
- **Snap to Grid（网格吸附）**: 拖拽时自动对齐到网格的辅助功能
- **Mini-map（小地图）**: 显示画布全局缩略图的导航组件
- **Lightbox（灯箱）**: 全屏查看媒体内容的模态视图

## 需求

### 需求 1：主题系统

**用户故事：** 作为用户，我希望能够在深色和浅色主题之间切换，以便在不同环境下获得舒适的视觉体验。

#### 验收标准

1. WHEN 系统启动时 THEN Project Canvas SHALL 检测操作系统主题偏好并自动应用对应的深色或浅色主题
2. WHEN 用户点击主题切换按钮 THEN Project Canvas SHALL 在深色和浅色主题之间切换，并将选择持久化到本地存储
3. WHEN 深色主题激活时 THEN Project Canvas SHALL 显示 `#09090b` 背景色配合白色微弱点阵网格
4. WHEN 浅色主题激活时 THEN Project Canvas SHALL 显示 `#fafafa` 背景色配合黑色微弱点阵网格
5. WHEN 主题切换时 THEN Project Canvas SHALL 使用平滑过渡动画（300ms）更新所有 UI 元素颜色

### 需求 2：画布导航

**用户故事：** 作为用户，我希望能够自由地在无限画布上导航，以便查看和管理分布在不同区域的内容。

#### 验收标准

1. WHEN 用户滚动鼠标滚轮 THEN Project Canvas SHALL 以光标位置为中心进行缩放，缩放范围为 10% 到 400%
2. WHEN 用户按住空格键并拖拽 THEN Project Canvas SHALL 平移画布视图
3. WHEN 用户拖拽节点接近其他节点边缘 THEN Project Canvas SHALL 显示红色对齐辅助线并自动吸附到 8px 网格
4. WHEN 画布内容存在时 THEN Project Canvas SHALL 在右下角显示可交互的小地图缩略图
5. WHEN 用户点击小地图区域 THEN Project Canvas SHALL 将主画布视图跳转到对应位置

### 需求 3：图片节点

**用户故事：** 作为用户，我希望能够在画布上添加和编辑图片，以便进行视觉化的项目规划。

#### 验收标准

1. WHEN 用户将图片文件拖拽到画布 THEN Project Canvas SHALL 创建图片节点并上传文件到服务器（限制 20MB）
2. WHEN 图片上传超过 20MB THEN Project Canvas SHALL 显示错误提示并拒绝上传
3. WHEN 用户选中图片节点并点击裁剪按钮 THEN Project Canvas SHALL 显示裁剪界面，允许用户调整可见区域
4. WHEN 用户确认裁剪 THEN Project Canvas SHALL 保存裁剪参数并更新图片显示
5. WHEN 图片节点被选中 THEN Project Canvas SHALL 在节点上方 12px 处显示包含裁剪按钮的胶囊工具栏

### 需求 4：视频节点

**用户故事：** 作为用户，我希望能够在画布上嵌入视频内容，以便整合多媒体项目资料。

#### 验收标准

1. WHEN 用户将视频文件拖拽到画布 THEN Project Canvas SHALL 创建视频节点并使用流式加载上传文件
2. WHEN 视频节点显示时 THEN Project Canvas SHALL 渲染视频缩略图和播放控制按钮
3. WHEN 用户点击视频播放按钮 THEN Project Canvas SHALL 在画布内播放视频
4. WHEN 用户点击静音按钮 THEN Project Canvas SHALL 切换视频音频状态
5. WHEN 视频节点被选中 THEN Project Canvas SHALL 在节点上方 12px 处显示胶囊工具栏

### 需求 5：富文本节点

**用户故事：** 作为用户，我希望能够创建和编辑富文本内容，以便记录项目笔记和说明。

#### 验收标准

1. WHEN 用户双击画布空白区域 THEN Project Canvas SHALL 创建新的富文本节点并进入编辑模式
2. WHEN 用户编辑富文本 THEN Project Canvas SHALL 提供所见即所得编辑器，支持 Markdown 语法
3. WHEN 用户选择文本并应用格式 THEN Project Canvas SHALL 支持粗体、斜体、标题、列表等格式
4. WHEN 用户设置节点背景色 THEN Project Canvas SHALL 应用便利贴样式背景或保持透明
5. WHEN 富文本节点被选中 THEN Project Canvas SHALL 在节点上方 12px 处显示胶囊工具栏

### 需求 6：上下文工具栏

**用户故事：** 作为用户，我希望选中元素时能看到相关操作选项，以便快速执行常用操作。

#### 验收标准

1. WHEN 用户选中任意节点 THEN Project Canvas SHALL 在节点正上方 12px 处显示胶囊形悬浮工具栏
2. WHEN 工具栏显示时 THEN Project Canvas SHALL 使用玻璃拟态效果（backdrop-blur-xl，80% 透明度）和弹簧动画
3. WHEN 工具栏显示时 THEN Project Canvas SHALL 包含通用按钮：复制、放大、下载、评论、层级调整、删除
4. WHEN 图片节点被选中 THEN Project Canvas SHALL 在工具栏中额外显示裁剪按钮
5. WHEN 用户点击工具栏按钮 THEN Project Canvas SHALL 执行对应操作并提供视觉反馈

### 需求 7：状态标签

**用户故事：** 作为用户，我希望能够为节点添加状态标签，以便追踪项目进度。

#### 验收标准

1. WHEN 用户右键点击节点 THEN Project Canvas SHALL 显示状态标签选择菜单（高优🔴、进行中🟡、完成🟢）
2. WHEN 用户选择状态标签 THEN Project Canvas SHALL 在节点右上角显示对应的彩色标签图标
3. WHEN 节点已有状态标签时 THEN Project Canvas SHALL 允许用户更改或移除标签
4. WHEN 状态标签变更时 THEN Project Canvas SHALL 立即持久化到本地存储

### 需求 8：节点连线

**用户故事：** 作为用户，我希望能够在节点之间创建连线，以便表达逻辑关系和依赖。

#### 验收标准

1. WHEN 用户从节点边缘拖拽 THEN Project Canvas SHALL 显示贝塞尔曲线预览并允许连接到目标节点
2. WHEN 连线创建成功 THEN Project Canvas SHALL 渲染平滑的贝塞尔曲线连接两个节点
3. WHEN 用户双击连线 THEN Project Canvas SHALL 允许在连线上添加文字标签（如"依赖于"）
4. WHEN 连接的节点移动时 THEN Project Canvas SHALL 自动更新连线路径
5. WHEN 用户选中连线并按删除键 THEN Project Canvas SHALL 移除该连线

### 需求 9：定点批注

**用户故事：** 作为用户，我希望能够在画布任意位置添加批注，以便记录想法和反馈。

#### 验收标准

1. WHEN 用户点击工具栏评论按钮 THEN Project Canvas SHALL 将光标变为图钉样式
2. WHEN 用户在画布上点击 THEN Project Canvas SHALL 在该位置创建评论标记点
3. WHEN 用户点击评论标记点 THEN Project Canvas SHALL 展开评论输入框
4. WHEN 用户输入评论内容 THEN Project Canvas SHALL 保存评论并显示评论数量指示器
5. WHEN 评论标记点折叠时 THEN Project Canvas SHALL 显示为小图钉图标

### 需求 10：分组功能

**用户故事：** 作为用户，我希望能够将多个节点编组，以便作为整体进行管理。

#### 验收标准

1. WHEN 用户框选多个节点 THEN Project Canvas SHALL 高亮显示选中的节点
2. WHEN 用户按下 Ctrl+G THEN Project Canvas SHALL 将选中节点创建为一个组
3. WHEN 用户拖拽组 THEN Project Canvas SHALL 同时移动组内所有节点
4. WHEN 用户双击组 THEN Project Canvas SHALL 进入组编辑模式，允许编辑内部节点
5. WHEN 用户按下 Ctrl+Shift+G THEN Project Canvas SHALL 解散选中的组

### 需求 11：历史记录

**用户故事：** 作为用户，我希望能够撤销和重做操作，以便纠正错误。

#### 验收标准

1. WHEN 用户按下 Ctrl+Z THEN Project Canvas SHALL 撤销最近的操作
2. WHEN 用户按下 Ctrl+Shift+Z THEN Project Canvas SHALL 重做最近撤销的操作
3. WHEN 操作发生时 THEN Project Canvas SHALL 记录节点位置移动、增删、连线变更、文本修改
4. WHEN 历史记录达到上限（100条） THEN Project Canvas SHALL 移除最早的记录

### 需求 12：全局搜索

**用户故事：** 作为用户，我希望能够快速搜索画布内容，以便定位特定节点。

#### 验收标准

1. WHEN 用户按下 Cmd+F 或 Ctrl+F THEN Project Canvas SHALL 显示搜索输入框
2. WHEN 用户输入搜索关键词 THEN Project Canvas SHALL 实时匹配文本节点和批注内容
3. WHEN 搜索结果存在时 THEN Project Canvas SHALL 高亮显示匹配项并显示结果数量
4. WHEN 用户选择搜索结果 THEN Project Canvas SHALL 将画布视图跳转并聚焦到该节点
5. WHEN 用户按下 Escape THEN Project Canvas SHALL 关闭搜索框并清除高亮

### 需求 13：数据持久化

**用户故事：** 作为用户，我希望我的工作能够自动保存，以便下次打开时恢复状态。

#### 验收标准

1. WHEN 画布内容变更时 THEN Project Canvas SHALL 在 2 秒内自动保存到本地 JSON 文件
2. WHEN 应用启动时 THEN Project Canvas SHALL 从本地存储加载上次保存的画布状态
3. WHEN 保存数据时 THEN Project Canvas SHALL 存储所有节点（位置、类型、内容、状态标签）和连线信息
4. WHEN 文件上传时 THEN Project Canvas SHALL 将图片存储到 `/uploads/images`，视频存储到 `/uploads/videos`

### 需求 14：节点注册系统

**用户故事：** 作为开发者，我希望系统具有可扩展的节点架构，以便未来添加新的节点类型（如 AI 生成节点）。

#### 验收标准

1. WHEN 系统初始化时 THEN Project Canvas SHALL 通过 NodeRegistry 模式注册所有节点类型
2. WHEN 新节点类型需要添加时 THEN Project Canvas SHALL 支持通过注册接口扩展，无需修改核心代码
3. WHEN 节点渲染时 THEN Project Canvas SHALL 根据节点类型从注册表获取对应的渲染组件
4. WHEN 节点序列化时 THEN Project Canvas SHALL 使用统一的数据格式，支持类型字段扩展
