import React, { useState, useEffect, useRef } from 'react';
import { Film } from 'lucide-react';

const EXERCISE_VIDEO_CACHE_NAME = 'gympax-exercise-video-cache-v1';
const inMemoryExerciseBlobUrls: Record<string, string> = {};
const inflightRequests: Record<string, Promise<string> | undefined> = {};

// Concurrency limiter so slow internet connections are never overwhelmed by 20+ parallel video fetches
const MAX_CONCURRENT_VIDEO_DOWNLOADS = 3;
let activeDownloadsCount = 0;
const downloadQueue: Array<() => void> = [];

function enqueueDownload<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      activeDownloadsCount++;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeDownloadsCount--;
          const next = downloadQueue.shift();
          if (next) next();
        });
    };

    if (activeDownloadsCount < MAX_CONCURRENT_VIDEO_DOWNLOADS) {
      run();
    } else {
      downloadQueue.push(run);
    }
  });
}

/**
 * Fetches an exercise video through persistent CacheStorage and returns an in-memory Blob URL
 * for instant, stutter-free playback even on slow connections.
 */
export async function resolveCachedExerciseVideoUrl(src: string): Promise<string> {
  if (!src || src.startsWith('blob:') || src.startsWith('data:')) {
    return src;
  }

  if (inMemoryExerciseBlobUrls[src]) {
    return inMemoryExerciseBlobUrls[src];
  }

  if (inflightRequests[src]) {
    return inflightRequests[src];
  }

  const promise = enqueueDownload(async () => {
    try {
      let response: Response | undefined;
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cache = await window.caches.open(EXERCISE_VIDEO_CACHE_NAME);
        response = await cache.match(src);
        if (!response) {
          const fetched = await fetch(src, { mode: 'cors', credentials: 'omit' });
          if (fetched.ok) {
            await cache.put(src, fetched.clone()).catch(() => undefined);
            response = fetched;
          }
        }
      } else {
        const fetched = await fetch(src, { mode: 'cors', credentials: 'omit' });
        if (fetched.ok) {
          response = fetched;
        }
      }

      if (response && response.ok) {
        const blob = await response.blob();
        if (blob.size > 0) {
          const blobUrl = URL.createObjectURL(blob);
          inMemoryExerciseBlobUrls[src] = blobUrl;
          return blobUrl;
        }
      }
    } catch {
      // Fallback to direct URL if CORS or network error occurs
    }
    return src;
  }).finally(() => {
    delete inflightRequests[src];
  });

  inflightRequests[src] = promise;
  return promise;
}

export interface OptimizedExerciseVideoProps {
  src: string;
  className?: string;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
  playsInline?: boolean;
  controls?: boolean;
  playbackRate?: number;
  isPlaying?: boolean;
  priority?: boolean;
  onError?: () => void;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export const OptimizedExerciseVideo: React.FC<OptimizedExerciseVideoProps> = ({
  src,
  className = '',
  autoPlay = true,
  loop = true,
  muted = true,
  playsInline = true,
  controls = false,
  playbackRate = 1,
  isPlaying = true,
  priority = false,
  onError,
  videoRef: externalVideoRef
}) => {
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeVideoRef = externalVideoRef || internalVideoRef;

  const [isInView, setIsInView] = useState<boolean>(() => priority || Boolean(inMemoryExerciseBlobUrls[src]));
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => inMemoryExerciseBlobUrls[src] || '');
  const [isReady, setIsReady] = useState<boolean>(() => Boolean(inMemoryExerciseBlobUrls[src]));

  // Observe viewport visibility so offscreen exercise rows don't compete for bandwidth or GPU decoding
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Resolve cached Blob URL when in view (or immediately if priority/already cached)
  useEffect(() => {
    let isMounted = true;
    if (!src) return;

    if (inMemoryExerciseBlobUrls[src]) {
      setResolvedSrc(inMemoryExerciseBlobUrls[src]);
      setIsReady(true);
      return;
    }

    if (!isInView && !priority) {
      return;
    }

    setIsReady(false);
    resolveCachedExerciseVideoUrl(src).then(url => {
      if (isMounted) {
        setResolvedSrc(url);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [src, isInView, priority]);

  // Pause video when scrolled out of viewport or when isPlaying=false; resume when visible
  useEffect(() => {
    const vid = activeVideoRef.current;
    if (!vid || !resolvedSrc) return;

    vid.playbackRate = playbackRate;

    if (isInView && isPlaying && autoPlay) {
      if (vid.paused) {
        vid.play().catch(() => undefined);
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [isInView, isPlaying, autoPlay, playbackRate, resolvedSrc, activeVideoRef]);

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {!isReady && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-zinc-900/90 animate-pulse pointer-events-none"
        >
          <Film className="w-3.5 h-3.5 text-amber-400/50" />
        </div>
      )}

      {resolvedSrc && (
        <video
          ref={activeVideoRef}
          key={resolvedSrc}
          src={resolvedSrc}
          autoPlay={autoPlay && isInView}
          loop={loop}
          muted={muted}
          playsInline={playsInline}
          controls={controls}
          preload="auto"
          onLoadedData={e => {
            setIsReady(true);
            const vid = e.currentTarget;
            vid.playbackRate = playbackRate;
            if (autoPlay && isPlaying && isInView && vid.paused) {
              vid.play().catch(() => undefined);
            }
          }}
          onCanPlay={e => {
            setIsReady(true);
            const vid = e.currentTarget;
            vid.playbackRate = playbackRate;
            if (autoPlay && isPlaying && isInView && vid.paused) {
              vid.play().catch(() => undefined);
            }
          }}
          onError={() => {
            if (onError) onError();
          }}
          style={{ willChange: 'transform', transform: 'translateZ(0)' }}
          className={`${className} transition-opacity duration-200 ${isReady ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
};
