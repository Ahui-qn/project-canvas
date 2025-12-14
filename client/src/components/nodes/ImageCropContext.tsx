/**
 * ImageCropContext
 * 
 * 图片裁剪上下文，用于管理裁剪模态框状态
 * 
 * 需求: 3.3, 3.4
 */

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { CropArea } from '../../types';
import { ImageCropModal } from './ImageCropModal';

interface CropTarget {
  nodeId: string;
  src: string;
  initialCrop?: CropArea;
}

interface ImageCropContextValue {
  /** 打开裁剪模态框 */
  openCropModal: (target: CropTarget) => void;
  /** 关闭裁剪模态框 */
  closeCropModal: () => void;
  /** 当前是否正在裁剪 */
  isCropping: boolean;
  /** 当前裁剪的节点 ID */
  croppingNodeId: string | null;
}

const ImageCropContext = createContext<ImageCropContextValue | null>(null);

export interface ImageCropProviderProps {
  children: ReactNode;
  /** 裁剪确认回调 */
  onCropConfirm: (nodeId: string, crop: CropArea) => void;
  /** 清除裁剪回调 */
  onCropClear: (nodeId: string) => void;
}

/**
 * ImageCropProvider 组件
 */
export function ImageCropProvider({ 
  children, 
  onCropConfirm,
  onCropClear,
}: ImageCropProviderProps) {
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);

  const openCropModal = useCallback((target: CropTarget) => {
    setCropTarget(target);
  }, []);

  const closeCropModal = useCallback(() => {
    setCropTarget(null);
  }, []);

  const handleConfirm = useCallback((crop: CropArea) => {
    if (cropTarget) {
      onCropConfirm(cropTarget.nodeId, crop);
      setCropTarget(null);
    }
  }, [cropTarget, onCropConfirm]);

  const handleClear = useCallback(() => {
    if (cropTarget) {
      onCropClear(cropTarget.nodeId);
      setCropTarget(null);
    }
  }, [cropTarget, onCropClear]);

  const value: ImageCropContextValue = {
    openCropModal,
    closeCropModal,
    isCropping: cropTarget !== null,
    croppingNodeId: cropTarget?.nodeId ?? null,
  };

  return (
    <ImageCropContext.Provider value={value}>
      {children}
      {cropTarget && (
        <ImageCropModal
          src={cropTarget.src}
          initialCrop={cropTarget.initialCrop}
          onConfirm={handleConfirm}
          onCancel={closeCropModal}
          onClear={handleClear}
        />
      )}
    </ImageCropContext.Provider>
  );
}

/**
 * 使用图片裁剪上下文的 Hook
 */
export function useImageCrop(): ImageCropContextValue {
  const context = useContext(ImageCropContext);
  if (!context) {
    throw new Error('useImageCrop must be used within an ImageCropProvider');
  }
  return context;
}

/**
 * 可选的图片裁剪上下文 Hook（不抛出错误）
 */
export function useImageCropOptional(): ImageCropContextValue | null {
  return useContext(ImageCropContext);
}
