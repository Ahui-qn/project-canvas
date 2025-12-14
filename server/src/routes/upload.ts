import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { mkdir, unlink } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = Router();

// 文件大小限制（导出供测试使用）
export const IMAGE_MAX_SIZE = 20 * 1024 * 1024; // 20MB
export const VIDEO_MAX_SIZE = 500 * 1024 * 1024; // 500MB

// 支持的文件类型（导出供测试使用）
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];

// 确保上传目录存在
const uploadsDir = join(__dirname, '../../uploads');
const imagesDir = join(uploadsDir, 'images');
const videosDir = join(uploadsDir, 'videos');

// 导出目录路径供测试使用
export const UPLOAD_DIRS = {
  base: uploadsDir,
  images: imagesDir,
  videos: videosDir,
};

async function ensureUploadDirs() {
  await mkdir(imagesDir, { recursive: true });
  await mkdir(videosDir, { recursive: true });
}
ensureUploadDirs();

// 配置 Multer 存储
const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) {
      cb(null, imagesDir);
    } else if (VIDEO_TYPES.includes(file.mimetype)) {
      cb(null, videosDir);
    } else {
      cb(new Error('不支持的文件类型'), '');
    }
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

// 文件过滤器
const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (IMAGE_TYPES.includes(file.mimetype) || VIDEO_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件类型'));
  }
};

// 图片上传 Multer 实例（限制 20MB）
const uploadImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: IMAGE_MAX_SIZE,
  },
});

// 视频上传 Multer 实例（限制 500MB）
const uploadVideo = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: VIDEO_MAX_SIZE,
  },
});

// 上传图片
router.post('/image', uploadImage.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '未提供文件' });
    }

    const fileUrl = `/uploads/images/${req.file.filename}`;
    return res.json({
      success: true,
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size,
      type: 'image',
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: '上传失败' });
  }
});

// 上传视频（流式上传）
router.post('/video', uploadVideo.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '未提供文件' });
    }

    const fileUrl = `/uploads/videos/${req.file.filename}`;
    return res.json({
      success: true,
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size,
      type: 'video',
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: '上传失败' });
  }
});

// 错误处理中间件
router.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: '文件大小超过限制',
          code: 'FILE_TOO_LARGE',
        });
      }
    }
    return res.status(400).json({ success: false, error: err.message });
  }
);

export { router as uploadRouter };
