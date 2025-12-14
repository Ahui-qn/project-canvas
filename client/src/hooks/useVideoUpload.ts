/**
 * useVideoUpload Hook
 * 
 * 处理视频拖拽上传功能
 * - 支持拖拽文件到画布
 * - 验证文件类型和大小
 * - 使用流式上传到服务器
 * 
 * 需求: 4.1
 */

import { useCallback, useState } from 'react';

// API 基础 URL
const API_BASE_URL = 'http://localhost:3001';

// 文件大小限制
export const VIDEO_MAX_SIZE = 500 * 1024 * 1024; // 500MB

// 支持的视频类型
export const SUPPORTED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
];

// 上传响应接口
export interface VideoUploadResponse {
  success: boolean;
  url?: string;
  filename?: string;
  size?: number;
  type?: string;
  error?: string;
  code?: string;
}

// 上传状态
export interface VideoUploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
}

// Hook 返回值
export interface UseVideoUploadReturn {
  uploadState: VideoUploadState;
  uploadVideo: (file: File) => Promise<VideoUploadResponse>;
  validateFile: (file: File) => { valid: boolean; error?: string };
  resetState: () => void;
}

/**
 * 验证文件是否为有效的视频文件
 */
export function validateVideoFile(file: File): { valid: boolean; error?: string } {
  // 检查文件类型
  if (!SUPPORTED_VIDEO_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `不支持的文件类型: ${file.type}。支持的类型: MP4, WebM, MOV, AVI`,
    };
  }

  // 检查文件大小
  if (file.size > VIDEO_MAX_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `文件大小 (${sizeMB}MB) 超过限制 (500MB)`,
    };
  }

  return { valid: true };
}

/**
 * 上传视频到服务器（流式上传）
 */
export async function uploadVideoToServer(file: File): Promise<VideoUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(`${API_BASE_URL}/api/upload/video`, {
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

    return data as VideoUploadResponse;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络错误',
      code: 'NETWORK_ERROR',
    };
  }
}

/**
 * 视频上传 Hook
 */
export function useVideoUpload(): UseVideoUploadReturn {
  const [uploadState, setUploadState] = useState<VideoUploadState>({
    isUploading: false,
    progress: 0,
    error: null,
  });

  // 验证文件
  const validateFile = useCallback((file: File) => {
    return validateVideoFile(file);
  }, []);

  // 上传视频
  const uploadVideo = useCallback(async (file: File): Promise<VideoUploadResponse> => {
    // 先验证文件
    const validation = validateVideoFile(file);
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
      const result = await uploadVideoToServer(file);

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
    uploadVideo,
    validateFile,
    resetState,
  };
}

export default useVideoUpload;
