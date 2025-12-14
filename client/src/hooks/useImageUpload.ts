/**
 * useImageUpload Hook
 * 
 * 处理图片拖拽上传功能
 * - 支持拖拽文件到画布
 * - 验证文件类型和大小
 * - 上传到服务器
 * 
 * 需求: 3.1, 3.2
 */

import { useCallback, useState } from 'react';

// API 基础 URL
const API_BASE_URL = 'http://localhost:3001';

// 文件大小限制
export const IMAGE_MAX_SIZE = 20 * 1024 * 1024; // 20MB

// 支持的图片类型
export const SUPPORTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

// 上传响应接口
export interface UploadResponse {
  success: boolean;
  url?: string;
  filename?: string;
  size?: number;
  type?: string;
  error?: string;
  code?: string;
}

// 上传状态
export interface UploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
}

// Hook 返回值
export interface UseImageUploadReturn {
  uploadState: UploadState;
  uploadImage: (file: File) => Promise<UploadResponse>;
  validateFile: (file: File) => { valid: boolean; error?: string };
  resetState: () => void;
}

/**
 * 验证文件是否为有效的图片文件
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // 检查文件类型
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `不支持的文件类型: ${file.type}。支持的类型: JPEG, PNG, GIF, WebP, SVG`,
    };
  }

  // 检查文件大小
  if (file.size > IMAGE_MAX_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `文件大小 (${sizeMB}MB) 超过限制 (20MB)`,
    };
  }

  return { valid: true };
}

/**
 * 上传图片到服务器
 */
export async function uploadImageToServer(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(`${API_BASE_URL}/api/upload/image`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || '上传失败',
        code: data.code,
      };
    }

    return data as UploadResponse;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络错误',
      code: 'NETWORK_ERROR',
    };
  }
}

/**
 * 图片上传 Hook
 */
export function useImageUpload(): UseImageUploadReturn {
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    error: null,
  });

  // 验证文件
  const validateFile = useCallback((file: File) => {
    return validateImageFile(file);
  }, []);

  // 上传图片
  const uploadImage = useCallback(async (file: File): Promise<UploadResponse> => {
    // 先验证文件
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setUploadState(prev => ({
        ...prev,
        error: validation.error || '文件验证失败',
      }));
      return {
        success: false,
        error: validation.error,
      };
    }

    // 开始上传
    setUploadState({
      isUploading: true,
      progress: 0,
      error: null,
    });

    try {
      const result = await uploadImageToServer(file);

      if (result.success) {
        setUploadState({
          isUploading: false,
          progress: 100,
          error: null,
        });
      } else {
        setUploadState({
          isUploading: false,
          progress: 0,
          error: result.error || '上传失败',
        });
      }

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '上传失败';
      setUploadState({
        isUploading: false,
        progress: 0,
        error: errorMessage,
      });
      return {
        success: false,
        error: errorMessage,
      };
    }
  }, []);

  // 重置状态
  const resetState = useCallback(() => {
    setUploadState({
      isUploading: false,
      progress: 0,
      error: null,
    });
  }, []);

  return {
    uploadState,
    uploadImage,
    validateFile,
    resetState,
  };
}

export default useImageUpload;
