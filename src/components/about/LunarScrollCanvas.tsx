import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';

const LUNAR_FRAME_COUNT = 140;

interface LunarScrollCanvasProps {
  progress: MotionValue<number>;
  reduceMotion: boolean;
  /** When false (Reading List / Blog), pauses scroll scrubbing & cursor parallax so the backdrop stays completely still. */
  active: boolean;
}

const FRAME_BASE = `${import.meta.env.BASE_URL}lunar-frames/`;

function frameUrl(index: number): string {
  return `${FRAME_BASE}frame-${String(index).padStart(3, '0')}.webp`;
}

const LUNAR_POSTER_URL = frameUrl(0);

/**
 * Module-level frame cache so navigating away (Reading List / Blog) and back to About Me
 * renders immediately from memory with zero duplicate network fetches.
 */
const frameCache: Array<HTMLImageElement | null> = Array.from({ length: LUNAR_FRAME_COUNT }, () => null);
const frameReady: boolean[] = Array.from({ length: LUNAR_FRAME_COUNT }, () => false);
let preloadStarted = false;
const listeners = new Set<(index: number) => void>();

/** Interleaved progressive load order: frame 0 first, then every 8th, 4th, 2nd, then remaining odd frames. */
function buildProgressiveOrder(count: number): number[] {
  const order: number[] = [];
  const seen = new Set<number>();
  for (const step of [8, 4, 2, 1]) {
    for (let i = 0; i < count; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

function startProgressivePreload() {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;

  const queue = buildProgressiveOrder(LUNAR_FRAME_COUNT);
  let cursor = 0;
  const CONCURRENCY = 6;

  const loadIndex = (index: number): Promise<void> =>
    new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      const finish = (ok: boolean) => {
        if (ok && img.naturalWidth > 0) {
          frameCache[index] = img;
          frameReady[index] = true;
          listeners.forEach((cb) => cb(index));
        }
        resolve();
      };
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => finish(true), () => finish(true));
        } else {
          finish(true);
        }
      };
      img.onerror = () => finish(false);
      img.src = frameUrl(index);
    });

  const first = queue[cursor++];
  void loadIndex(first).then(() => {
    const worker = async () => {
      while (cursor < queue.length) {
        const nextIdx = queue[cursor++];
        await loadIndex(nextIdx);
      }
    };
    for (let w = 0; w < CONCURRENCY; w += 1) {
      void worker();
    }
  });
}

function findNearestReadyFrame(targetIndex: number): HTMLImageElement | null {
  if (frameReady[targetIndex] && frameCache[targetIndex]) {
    return frameCache[targetIndex];
  }
  for (let offset = 1; offset < LUNAR_FRAME_COUNT; offset += 1) {
    const right = targetIndex + offset;
    if (right < LUNAR_FRAME_COUNT && frameReady[right] && frameCache[right]) {
      return frameCache[right];
    }
    const left = targetIndex - offset;
    if (left >= 0 && frameReady[left] && frameCache[left]) {
      return frameCache[left];
    }
  }
  return null;
}

export default function LunarScrollCanvas({ progress, reduceMotion, active }: LunarScrollCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const syncActiveRef = useRef<((isActive: boolean) => void) | null>(null);

  useEffect(() => {
    activeRef.current = active;
    syncActiveRef.current?.(active);
  }, [active]);

  useEffect(() => {
    startProgressivePreload();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const maxIndex = LUNAR_FRAME_COUNT - 1;
    let width = 0;
    let height = 0;
    let dpr = 1;

    let targetFrame = activeRef.current ? Math.max(0, Math.min(1, progress.get())) * maxIndex : 0;
    let currentFrame = targetFrame;
    let lastDrawnFrame = -1;
    let lastDrawnPtrX = 0;
    let lastDrawnPtrY = 0;

    let ptrTargetX = 0;
    let ptrTargetY = 0;
    let ptrX = 0;
    let ptrY = 0;

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (frameFloat: number, force = false) => {
      if (width === 0 || height === 0) return;
      const clampedIdx = Math.max(0, Math.min(maxIndex, Math.round(frameFloat)));
      const img = findNearestReadyFrame(clampedIdx);
      if (!img) return;

      const ptrMoved = Math.abs(ptrX - lastDrawnPtrX) > 0.0005 || Math.abs(ptrY - lastDrawnPtrY) > 0.0005;
      if (!force && clampedIdx === lastDrawnFrame && !ptrMoved) return;

      lastDrawnFrame = clampedIdx;
      lastDrawnPtrX = ptrX;
      lastDrawnPtrY = ptrY;

      const isNarrow = width < 900;
      const bleed = !reduceMotion && !isNarrow ? 1.024 : 1.0;

      const imgW = img.naturalWidth;
      const imgH = img.naturalHeight;
      const scale = Math.max(width / imgW, height / imgH) * bleed;
      const drawW = imgW * scale;
      const drawH = imgH * scale;

      const focalX = isNarrow ? 0.72 : 0.54;
      const focalY = 0.5;
      const maxParallaxX = !reduceMotion && !isNarrow ? 11 : 0;
      const maxParallaxY = !reduceMotion && !isNarrow ? 7 : 0;

      const dx = (width - drawW) * focalX - ptrX * maxParallaxX;
      const dy = (height - drawH) * focalY - ptrY * maxParallaxY;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      drawFrame(currentFrame, true);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (reduceMotion) {
        currentFrame = targetFrame;
        ptrX = 0;
        ptrY = 0;
        drawFrame(currentFrame);
        return;
      }

      const frameDamp = 1 - Math.exp(-10.5 * dt);
      const ptrDamp = 1 - Math.exp(-4.5 * dt);

      currentFrame += (targetFrame - currentFrame) * frameDamp;
      ptrX += (ptrTargetX - ptrX) * ptrDamp;
      ptrY += (ptrTargetY - ptrY) * ptrDamp;

      drawFrame(currentFrame);

      const frameSettled = Math.abs(targetFrame - currentFrame) < 0.015;
      const ptrSettled = Math.abs(ptrTargetX - ptrX) < 0.002 && Math.abs(ptrTargetY - ptrY) < 0.002;

      if (!frameSettled || !ptrSettled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentFrame = targetFrame;
        ptrX = ptrTargetX;
        ptrY = ptrTargetY;
        drawFrame(currentFrame);
      }
    };

    const requestTick = () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    resize();

    const unsubProgress = progress.on('change', (latest) => {
      if (!activeRef.current) return;
      targetFrame = Math.max(0, Math.min(1, latest)) * maxIndex;
      if (reduceMotion) {
        currentFrame = targetFrame;
        drawFrame(currentFrame);
      } else {
        requestTick();
      }
    });

    const onFrameLoaded = (loadedIndex: number) => {
      const targetIdx = Math.round(currentFrame);
      if (loadedIndex === 0 || Math.abs(loadedIndex - targetIdx) <= 8) {
        drawFrame(currentFrame, true);
      }
    };
    listeners.add(onFrameLoaded);

    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current || reduceMotion || window.innerWidth < 900) return;
      ptrTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
      ptrTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
      requestTick();
    };

    // Gently re-center cursor parallax when leaving About Me (keeps current lunar frame rock-steady during camera pan!)
    syncActiveRef.current = (isActive: boolean) => {
      if (!isActive) {
        ptrTargetX = 0;
        ptrTargetY = 0;
        requestTick();
      } else {
        targetFrame = Math.max(0, Math.min(1, progress.get())) * maxIndex;
        requestTick();
      }
    };

    window.addEventListener('resize', resize);
    if (!reduceMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    return () => {
      syncActiveRef.current = null;
      unsubProgress();
      listeners.delete(onFrameLoaded);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [progress, reduceMotion]);

  return (
    <div className="cosmic-lunar-layer" aria-hidden="true">
      <img
        src={LUNAR_POSTER_URL}
        alt=""
        className="about-scene__poster"
        fetchPriority="high"
        decoding="async"
      />
      <canvas ref={canvasRef} className="about-scene__canvas" />
    </div>
  );
}
