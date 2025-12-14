/**
 * VideoNode 组件
 * 
 * 视频节点组件，支持：
 * - 拖拽上传视频
 * - 渲染视频缩略图和播放控制
 * - 画布内播放/暂停
 * - 静音/取消静音切换
 * 
 * 需求: 4.1, 4.2, 4.3, 4.4
 */

import { memo, useCallback, useState, useRef, useMemo, useEffect } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { VideoNodeData } from '../../types';

// API 基础 URL
const API_BASE_URL = 'http://localhost:3001';

// 视频节点 Props
export interface VideoNodeProps {
  id: string;
  data: VideoNodeData;
  selected?: boolean;
}

/**
 * 切换静音状态
 * 连续两次切换后应恢复到初始状态（幂等性）
 * Property 20: 静音状态切换
 */
export function toggleMuteState(currentMuted: boolean): boolean {
  return !currentMuted;
}

/**
 * VideoNode 组件
 */
function VideoNodeComponent({ id, data, selected }: VideoNodeProps) {
  const { src, thumbnail, isPlaying: initialPlaying, isMuted: initialMuted, statusTag } = data;
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(initialPlaying);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [showControls, setShowControls] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // 计算视频 URL（处理相对路径）
  const videoUrl = useMemo(() => {
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
      return src;
    }
    // 相对路径，添加 API 基础 URL
    return `${API_BASE_URL}${src}`;
  }, [src]);

  // 计算缩略图 URL
  const thumbnailUrl = useMemo(() => {
    if (!thumbnail) return null;
    if (thumbnail.startsWith('http://') || thumbnail.startsWith('https://') || thumbnail.startsWith('data:')) {
      return thumbnail;
    }
    return `${API_BASE_URL}${thumbnail}`;
  }, [thumbnail]);

  // 处理视频加载完成
  const handleLoadedData = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  // 处理视频加载错误
  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  // 播放/暂停切换 - 需求 4.3
  const handlePlayPause = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  }, [isPlaying]);

  // 静音切换 - 需求 4.4
  const handleMuteToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const newMutedState = toggleMuteState(isMuted);
    setIsMuted(newMutedState);
    if (videoRef.current) {
      videoRef.current.muted = newMutedState;
    }
  }, [isMuted]);

  // 同步视频播放状态
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => setIsPlaying(false);

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
    };
  }, []);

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
        min-w-[200px] min-h-[150px]
      `}
      data-testid={`video-node-${id}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      {/* 连接点 */}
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
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
          <span className="text-sm text-text-muted">视频加载失败</span>
        </div>
      )}

      {/* 视频内容 */}
      {!hasError && (
        <div className="relative">
          <video
            ref={videoRef}
            src={videoUrl}
            poster={thumbnailUrl || undefined}
            onLoadedData={handleLoadedData}
            onError={handleError}
            muted={isMuted}
            playsInline
            className={`
              block w-full h-auto max-w-[400px]
              ${isLoading ? 'invisible' : 'visible'}
            `}
          />

          {/* 播放控制覆盖层 - 需求 4.2, 4.3 */}
          <div
            className={`
              absolute inset-0 flex items-center justify-center
              bg-black/30 transition-opacity duration-200
              ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}
            `}
          >
            {/* 播放/暂停按钮 */}
            <button
              onClick={handlePlayPause}
              className="
                w-14 h-14 rounded-full bg-white/90 
                flex items-center justify-center
                hover:bg-white hover:scale-110
                transition-all duration-200
                shadow-lg
              "
              title={isPlaying ? '暂停' : '播放'}
            >
              {isPlaying ? (
                // 暂停图标
                <svg className="w-6 h-6 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                // 播放图标
                <svg className="w-6 h-6 text-gray-800 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
          </div>

          {/* 底部控制栏 - 需求 4.4 */}
          <div
            className={`
              absolute bottom-0 left-0 right-0
              flex items-center justify-end gap-2 p-2
              bg-gradient-to-t from-black/50 to-transparent
              transition-opacity duration-200
              ${showControls ? 'opacity-100' : 'opacity-0'}
            `}
          >
            {/* 静音按钮 */}
            <button
              onClick={handleMuteToggle}
              className="
                w-8 h-8 rounded-full bg-white/20
                flex items-center justify-center
                hover:bg-white/40
                transition-all duration-200
              "
              title={isMuted ? '取消静音' : '静音'}
            >
              {isMuted ? (
                // 静音图标
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                </svg>
              ) : (
                // 音量图标
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// 使用 memo 优化性能
export const VideoNode = memo(VideoNodeComponent);

export default VideoNode;
