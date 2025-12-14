import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 文件大小限制常量
export const FILE_LIMITS = {
  IMAGE_MAX_SIZE: 20 * 1024 * 1024, // 20MB
  VIDEO_MAX_SIZE: 500 * 1024 * 1024, // 500MB
};

// 支持的文件类型
export const SUPPORTED_TYPES = {
  IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  VIDEO: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
};

// 上传目录路径
export const UPLOAD_PATHS = {
  BASE: join(__dirname, '../../uploads'),
  IMAGES: join(__dirname, '../../uploads/images'),
  VIDEOS: join(__dirname, '../../uploads/videos'),
};

/**
 * 验证文件大小是否在限制范围内
 * @param size 文件大小（字节）
 * @param type 文件类型 'image' | 'video'
 * @returns { valid: boolean, shouldReject: boolean } 
 *   - valid: 文件大小是否有效（在限制内）
 *   - shouldReject: 是否应该拒绝上传
 */
export function validateFileSize(size: number, type: 'image' | 'video'): { valid: boolean; shouldReject: boolean } {
  // 负数或非数字大小无效
  if (size < 0 || !Number.isFinite(size)) {
    return { valid: false, shouldReject: true };
  }
  
  const limit = type === 'image' ? FILE_LIMITS.IMAGE_MAX_SIZE : FILE_LIMITS.VIDEO_MAX_SIZE;
  const isWithinLimit = size <= limit;
  
  return { 
    valid: isWithinLimit, 
    shouldReject: !isWithinLimit 
  };
}

/**
 * 简单验证文件大小（返回布尔值）
 * @param size 文件大小（字节）
 * @param type 文件类型 'image' | 'video'
 * @returns 是否在限制范围内
 */
export function isFileSizeValid(size: number, type: 'image' | 'video'): boolean {
  if (size < 0 || !Number.isFinite(size)) {
    return false;
  }
  const limit = type === 'image' ? FILE_LIMITS.IMAGE_MAX_SIZE : FILE_LIMITS.VIDEO_MAX_SIZE;
  return size <= limit;
}

/**
 * 根据 MIME 类型获取文件分类
 * @param mimeType MIME 类型
 * @returns 'image' | 'video' | null
 */
export function getFileCategory(mimeType: string): 'image' | 'video' | null {
  if (SUPPORTED_TYPES.IMAGE.includes(mimeType)) {
    return 'image';
  }
  if (SUPPORTED_TYPES.VIDEO.includes(mimeType)) {
    return 'video';
  }
  return null;
}

/**
 * 获取文件存储路径
 * @param category 文件分类
 * @returns 存储目录路径
 */
export function getStoragePath(category: 'image' | 'video'): string {
  return category === 'image' ? UPLOAD_PATHS.IMAGES : UPLOAD_PATHS.VIDEOS;
}

/**
 * 根据 MIME 类型获取存储目录名称
 * @param mimeType MIME 类型
 * @returns 'images' | 'videos' | null
 */
export function getStorageDirectory(mimeType: string): 'images' | 'videos' | null {
  const category = getFileCategory(mimeType);
  if (category === 'image') return 'images';
  if (category === 'video') return 'videos';
  return null;
}
