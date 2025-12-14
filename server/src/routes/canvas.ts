import { Router } from 'express';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import {
  DEFAULT_CANVAS_DATA,
  createPersistedData,
  serializeCanvasData,
  deserializeCanvasData,
  isValidPersistedData,
  CURRENT_VERSION,
} from '../services/canvasService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = Router();

// 数据文件路径（导出供测试使用）
export const dataDir = join(__dirname, '../../data');
export const dbPath = join(dataDir, 'db.json');

// 确保数据目录存在
async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

// 读取画布数据
router.get('/', async (_req, res) => {
  try {
    await ensureDataDir();

    if (!existsSync(dbPath)) {
      // 如果文件不存在，返回默认数据
      return res.json(DEFAULT_CANVAS_DATA);
    }

    const jsonData = await readFile(dbPath, 'utf-8');
    const parsed = deserializeCanvasData(jsonData);
    
    if (!parsed) {
      console.error('画布数据解析失败，返回默认数据');
      return res.json(DEFAULT_CANVAS_DATA);
    }

    return res.json(parsed);
  } catch (error) {
    console.error('读取画布数据失败:', error);
    return res.status(500).json({ error: '读取数据失败' });
  }
});

// 保存画布数据
router.post('/', async (req, res) => {
  try {
    await ensureDataDir();

    const { nodes, edges, viewport, settings } = req.body;

    const data = createPersistedData(
      { nodes, edges, viewport },
      settings
    );

    const jsonString = serializeCanvasData(data);
    await writeFile(dbPath, jsonString, 'utf-8');

    return res.json({ 
      success: true, 
      lastModified: data.lastModified,
      version: data.version,
    });
  } catch (error) {
    console.error('保存画布数据失败:', error);
    return res.status(500).json({ error: '保存数据失败' });
  }
});

export { router as canvasRouter };
