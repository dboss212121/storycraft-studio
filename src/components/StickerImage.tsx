import { useEffect, useState, type CSSProperties } from 'react';
import {
  ensureStickerBundleLoaded,
  isStickerBundleReady,
  resolveStickerSrc,
  subscribeStickerBundle,
} from '../services/stickerCache';

interface StickerImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
  loading?: 'lazy' | 'eager';
}

export function StickerImage({
  src,
  alt,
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

  const resolved = resolveStickerSrc(src);

  if (!resolved) {
    // Wait cleanly for the single bundle request rather than firing a separate SVG request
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
      style={style}
      draggable={draggable}
      loading={loading}
    />
  );
}
