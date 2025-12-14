import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  FILE_LIMITS,
  SUPPORTED_TYPES,
  isFileSizeValid,
  getFileCategory,
  getStorageDirectory,
} from './fileService.js';

/**
 * **Feature: project-canvas, Property 3: 文件大小验证**
 * **Validates: Requirements 3.1, 3.2**
 * 
 * *对于任意* 图片上传请求，当文件大小超过 20MB 时，系统应拒绝上传并返回错误；
 * 当文件大小不超过 20MB 时，上传应成功。
 */
describe('Property 3: 文件大小验证', () => {
  it('图片文件大小不超过 20MB 时应该允许上传', () => {
    fc.assert(
      fc.property(
        // 生成 0 到 20MB 范围内的文件大小
        fc.integer({ min: 0, max: FILE_LIMITS.IMAGE_MAX_SIZE }),
        (size) => {
          const result = isFileSizeValid(size, 'image');
          expect(result).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('图片文件大小超过 20MB 时应该拒绝上传', () => {
    fc.assert(
      fc.property(
        // 生成超过 20MB 的文件大小（20MB + 1 到 100MB）
        fc.integer({ min: FILE_LIMITS.IMAGE_MAX_SIZE + 1, max: 100 * 1024 * 1024 }),
        (size) => {
          const result = isFileSizeValid(size, 'image');
          expect(result).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('视频文件大小不超过 500MB 时应该允许上传', () => {
    fc.assert(
      fc.property(
        // 生成 0 到 500MB 范围内的文件大小
        fc.integer({ min: 0, max: FILE_LIMITS.VIDEO_MAX_SIZE }),
        (size) => {
          const result = isFileSizeValid(size, 'video');
          expect(result).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('视频文件大小超过 500MB 时应该拒绝上传', () => {
    fc.assert(
      fc.property(
        // 生成超过 500MB 的文件大小
        fc.integer({ min: FILE_LIMITS.VIDEO_MAX_SIZE + 1, max: 1000 * 1024 * 1024 }),
        (size) => {
          const result = isFileSizeValid(size, 'video');
          expect(result).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('边界值：恰好 20MB 的图片应该允许上传', () => {
    const result = isFileSizeValid(FILE_LIMITS.IMAGE_MAX_SIZE, 'image');
    expect(result).toBe(true);
  });

  it('边界值：恰好超过 20MB 一字节的图片应该拒绝', () => {
    const result = isFileSizeValid(FILE_LIMITS.IMAGE_MAX_SIZE + 1, 'image');
    expect(result).toBe(false);
  });
});

/**
 * **Feature: project-canvas, Property 17: 文件存储路径分类**
 * **Validates: Requirements 13.4**
 * 
 * *对于任意* 文件上传，图片文件应存储在 `/uploads/images` 目录，
 * 视频文件应存储在 `/uploads/videos` 目录。
 */
describe('Property 17: 文件存储路径分类', () => {
  it('所有图片 MIME 类型应该返回 images 目录', () => {
    fc.assert(
      fc.property(
        // 从支持的图片类型中随机选择
        fc.constantFrom(...SUPPORTED_TYPES.IMAGE),
        (mimeType) => {
          const directory = getStorageDirectory(mimeType);
          expect(directory).toBe('images');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('所有视频 MIME 类型应该返回 videos 目录', () => {
    fc.assert(
      fc.property(
        // 从支持的视频类型中随机选择
        fc.constantFrom(...SUPPORTED_TYPES.VIDEO),
        (mimeType) => {
          const directory = getStorageDirectory(mimeType);
          expect(directory).toBe('videos');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('图片类型应该被正确分类为 image', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...SUPPORTED_TYPES.IMAGE),
        (mimeType) => {
          const category = getFileCategory(mimeType);
          expect(category).toBe('image');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('视频类型应该被正确分类为 video', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...SUPPORTED_TYPES.VIDEO),
        (mimeType) => {
          const category = getFileCategory(mimeType);
          expect(category).toBe('video');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('不支持的 MIME 类型应该返回 null', () => {
    const unsupportedTypes = [
      'application/pdf',
      'text/plain',
      'application/json',
      'audio/mp3',
      'application/octet-stream',
    ];
    
    fc.assert(
      fc.property(
        fc.constantFrom(...unsupportedTypes),
        (mimeType) => {
          const category = getFileCategory(mimeType);
          const directory = getStorageDirectory(mimeType);
          expect(category).toBeNull();
          expect(directory).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });
});
