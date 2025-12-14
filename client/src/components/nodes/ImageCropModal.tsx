/**
 * ImageCropModal 组件
 * 
 * 图片裁剪模态框，支持：
 * - 可视化裁剪区域选择
 * - 保存裁剪参数
 * - 取消/确认操作
 * 
 * 需求: 3.3, 3.4
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import type { CropArea } from '../../types';

// API 基础 URL
const API_BASE_URL = 'http://localhost:3001';

export interface ImageCropModalProps {
  /** 图片 URL */
  src: string;
  /** 初始裁剪参数 */
  initialCrop?: CropArea;
  /** 确认裁剪回调 */
  onConfirm: (crop: CropArea) => void;
  /** 取消回调 */
  onCancel: () => void;
  /** 清除裁剪回调 */
  onClear?: () => void;
}

/**
 * 将 react-image-crop 的 PixelCrop 转换为 CropArea
 */
function pixelCropToCropArea(pixelCrop: PixelCrop): CropArea {
  return {
    x: Math.round(pixelCrop.x),
    y: Math.round(pixelCrop.y),
    width: Math.round(pixelCrop.width),
    height: Math.round(pixelCrop.height),
  };
}

/**
 * 将 CropArea 转换为 react-image-crop 的 Crop
 */
function cropAreaToCrop(cropArea: CropArea): Crop {
  return {
    unit: 'px',
    x: cropArea.x,
    y: cropArea.y,
    width: cropArea.width,
    height: cropArea.height,
  };
}


/**
 * ImageCropModal 组件
 */
export function ImageCropModal({
  src,
  initialCrop,
  onConfirm,
  onCancel,
  onClear,
}: ImageCropModalProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState<Crop | undefined>(
    initialCrop ? cropAreaToCrop(initialCrop) : undefined
  );
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | undefined>();
  // 计算图片 URL
  const imageUrl = src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')
    ? src
    : `${API_BASE_URL}${src}`;

  // 图片加载完成后设置初始裁剪区域
  const handleImageLoad = useCallback(() => {
    if (initialCrop) {
      setCompletedCrop({
        unit: 'px',
        x: initialCrop.x,
        y: initialCrop.y,
        width: initialCrop.width,
        height: initialCrop.height,
      });
    }
  }, [initialCrop]);

  // 处理裁剪变更
  const handleCropChange = useCallback((newCrop: Crop) => {
    setCrop(newCrop);
  }, []);

  // 处理裁剪完成
  const handleCropComplete = useCallback((pixelCrop: PixelCrop) => {
    setCompletedCrop(pixelCrop);
  }, []);

  // 确认裁剪
  const handleConfirm = useCallback(() => {
    if (completedCrop && completedCrop.width > 0 && completedCrop.height > 0) {
      onConfirm(pixelCropToCropArea(completedCrop));
    }
  }, [completedCrop, onConfirm]);

  // 清除裁剪
  const handleClear = useCallback(() => {
    setCrop(undefined);
    setCompletedCrop(undefined);
    onClear?.();
  }, [onClear]);

  // ESC 键关闭
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const hasValidCrop = completedCrop && completedCrop.width > 0 && completedCrop.height > 0;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div 
        className="bg-surface border border-border rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-text">裁剪图片</h2>
          <button
            onClick={onCancel}
            className="p-2 rounded-lg hover:bg-border/50 transition-colors"
            aria-label="关闭"
          >
            <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 裁剪区域 */}
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-canvas-bg">
          <ReactCrop
            crop={crop}
            onChange={handleCropChange}
            onComplete={handleCropComplete}
            className="max-w-full max-h-[60vh]"
          >
            <img
              ref={imgRef}
              src={imageUrl}
              alt="裁剪预览"
              onLoad={handleImageLoad}
              className="max-w-full max-h-[60vh] object-contain"
              crossOrigin="anonymous"
            />
          </ReactCrop>
        </div>

        {/* 裁剪信息 */}
        {hasValidCrop && (
          <div className="px-6 py-2 border-t border-border bg-surface/50">
            <p className="text-sm text-text-muted">
              裁剪区域: {Math.round(completedCrop.width)} × {Math.round(completedCrop.height)} px
              （位置: {Math.round(completedCrop.x)}, {Math.round(completedCrop.y)}）
            </p>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border">
          <div>
            {(initialCrop || hasValidCrop) && (
              <button
                onClick={handleClear}
                className="px-4 py-2 text-sm text-text-muted hover:text-text transition-colors"
              >
                清除裁剪
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm text-text-muted hover:text-text border border-border rounded-lg hover:bg-border/30 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              disabled={!hasValidCrop}
              className="px-4 py-2 text-sm text-white bg-accent rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              确认裁剪
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImageCropModal;
