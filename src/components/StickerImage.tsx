import { useEffect, useState, type CSSProperties } from 'react';
import {
  ensureStickerBundleLoaded,
  isPixelStickerSrc,
  isStickerBundleReady,
  resolveStickerSrc,
  subscribeStickerBundle,
} from '../services/stickerCache';
import type { ColorOverrideValue } from '../types/storybook';

interface StickerImageProps {
  src: string;
  alt: string;
  colorOverrides?: Record<string, ColorOverrideValue>;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
  loading?: 'lazy' | 'eager';
}

export function StickerImage({
  src,
  alt,
  colorOverrides,
  className,
  style,
  draggable = false,
  loading,
}: StickerImageProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (isStickerBundleReady() || src.startsWith('data:')) return;
    let active = true;
    const unsub = subscribeStickerBundle(() => {
      if (active) setTick((t) => t + 1);
    });
    void ensureStickerBundleLoaded();
    return () => {
      active = false;
      unsub();
    };
  }, [src]);

  const resolved = resolveStickerSrc(src, colorOverrides);
  const isPixel = isPixelStickerSrc(src);

  if (!resolved) {
    return (
      <div
        className={className}
        style={{
          width: '72%',
          height: '72%',
          borderRadius: 6,
          background: 'rgba(120, 113, 108, 0.12)',
          ...style,
        }}
        aria-label={alt}
      />
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      style={isPixel ? { imageRendering: 'pixelated', ...style } : style}
      draggable={draggable}
      loading={loading}
    />
  );
}
