/**
 * ImageNode 组件
 * 
 * 图片节点组件，支持：
 * - 拖拽上传图片
 * - 渲染图片内容
 * - 支持缩放
 * - 显示裁剪区域
 * - 双击打开裁剪界面
 * 
 * 需求: 3.1, 3.3, 3.4
 */

import { memo, useCallback, useState, useRef, useMemo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { ImageNodeData, CropArea } from '../../types';
import { useImageCropOptional } from './ImageCropContext';

// API 基础 URL
const API_BASE_URL = 'http://localhost:3001';

// 图片节点 Props
export interface ImageNodeProps {
  id: string;
  data: ImageNodeData;
  selected?: boolean;
}

/**
 * 计算裁剪后的图片样式
 */
function getCroppedImageStyle(crop: CropArea | undefined): React.CSSProperties {
  if (!crop) {
    return {};
  }
  
  // 使用 object-fit 和 object-position 实现裁剪效果
  return {
    objectFit: 'none',
    objectPosition: `-${crop.x}px -${crop.y}px`,
    width: `${crop.width}px`,
    height: `${crop.height}px`,
  };
}

/**
 * ImageNode 组件
 */
function ImageNodeComponent({ id, data, selected }: ImageNodeProps) {
  const { src, alt, crop, statusTag } = data;
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const imageCrop = useImageCropOptional();

  // 处理图片加载完成
  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  // 处理图片加载错误
  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  // 计算图片 URL（处理相对路径）
  const imageUrl = useMemo(() => {
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
      return src;
    }
    // 相对路径，添加 API 基础 URL
    return `${API_BASE_URL}${src}`;
  }, [src]);

  // 裁剪样式
  const croppedStyle = useMemo(() => getCroppedImageStyle(crop), [crop]);

  // 双击打开裁剪界面 - 需求 3.3
  const handleDoubleClick = useCallback(() => {
    if (imageCrop) {
      imageCrop.openCropModal({
        nodeId: id,
        src: src,
        initialCrop: crop,
      });
    }
  }, [imageCrop, id, src, crop]);

  // 状态标签颜色映射
  const statusColors: Record<string, string> = {
    'high-priority': 'bg-status-high-priority',
    'in-progress': 'bg-status-in-progress',
    'completed': 'bg-status-completed',
  };

  return (
    <div
      className={`
        node-card relative overflow-hidden
        ${selected ? 'node-selected' : ''}
        min-w-[100px] min-h-[100px]
        ${imageCrop ? 'cursor-pointer' : ''}
      `}
      data-testid={`image-node-${id}`}
      onDoubleClick={handleDoubleClick}
      title={imageCrop ? '双击裁剪图片' : undefined}
    >
      {/* 连接点 - 位于节点外部，选中时显示更大的点击区域 */}
      <Handle
        type="target"
        position={Position.Left}
        className={`
          !w-4 !h-4 !bg-accent !border-2 !border-surface !rounded-full
          !-left-2 transition-all duration-200
          ${selected ? '!opacity-100 !scale-100' : '!opacity-0 !scale-75'}
          hover:!scale-125 hover:!bg-accent/80
        `}
      />
      <Handle
        type="source"
        position={Position.Right}
        className={`
          !w-4 !h-4 !bg-accent !border-2 !border-surface !rounded-full
          !-right-2 transition-all duration-200
          ${selected ? '!opacity-100 !scale-100' : '!opacity-0 !scale-75'}
          hover:!scale-125 hover:!bg-accent/80
        `}
      />

      {/* 状态标签 */}
      {statusTag && (
        <div
          className={`
            absolute top-2 right-2 z-10
            status-tag ${statusColors[statusTag]}
          `}
          title={statusTag}
        />
      )}

      {/* 加载状态 */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* 错误状态 */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface p-4">
          <svg
            className="w-12 h-12 text-text-muted mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-sm text-text-muted">图片加载失败</span>
        </div>
      )}

      {/* 图片内容 */}
      {!hasError && (
        <div className={`${crop ? 'overflow-hidden' : ''}`} style={crop ? { width: crop.width, height: crop.height } : {}}>
          <img
            ref={imgRef}
            src={imageUrl}
            alt={alt || '图片'}
            onLoad={handleLoad}
            onError={handleError}
            className={`
              block max-w-full
              ${isLoading ? 'invisible' : 'visible'}
              ${!crop ? 'w-full h-auto' : ''}
            `}
            style={croppedStyle}
            draggable={false}
          />
        </div>
      )}
    </div>
  );
}

// 使用 memo 优化性能
export const ImageNode = memo(ImageNodeComponent);

export default ImageNode;
