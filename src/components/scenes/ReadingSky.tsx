import { useEffect, useRef } from 'react';
import { createSeededRandom } from '../../lib/random';
import { bookConstellations, type Constellation } from './constellations';

interface ReadingSkyProps {
  /** The book currently being read past, or null before one is known. */
  bookId: string | null;
  active: boolean;
  reduceMotion: boolean;
}

interface Star {
  radius: number;
  angle: number;
  size: number;
  alpha: number;
  color: string;
  delay: number;
  bend: number;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  fromGlow: number;
  glow: number;
}

const STAR_COUNT = 240;
const DURATION = 1700;
/** How far the whole sky turns around its pole for each change of book. */
const SKY_TURN = 0.3;
const PALETTE = ['#f5f3ec', '#d6e3ff', '#f7dfb0', '#b8ceff'];
const bookOrder = Object.keys(bookConstellations);

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function createStars(): Star[] {
  const rand = createSeededRandom(77231);
  return Array.from({ length: STAR_COUNT }, () => ({
    radius: Math.sqrt(rand()),
    angle: rand() * Math.PI * 2,
    size: 0.5 + Math.pow(rand(), 2.4) * 1.3,
    alpha: 0.2 + rand() * 0.5,
    color: PALETTE[Math.floor(rand() * PALETTE.length)],
    delay: rand() * 0.28,
    bend: (rand() - 0.5) * 0.5,
    x: 0, y: 0, fromX: 0, fromY: 0, fromGlow: 0, glow: 0,
  }));
}

/** Star canopy that turns and regroups into a different constellation for each book. */
export default function ReadingSky({ bookId, active, reduceMotion }: ReadingSkyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showRef = useRef<((id: string | null) => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const stars = createStars();
    let width = 0;
    let height = 0;
    let shape: Constellation | null = null;
    let previous: Constellation | null = null;
    let previousPoints: Array<[number, number]> = [];
    let fromAngle = 0;
    let toAngle = 0;
    let skyAngle = 0;
    let startedAt = 0;
    let progress = 1;
    let rafId = 0;

    const vertex = ([px, py]: [number, number]): [number, number] => {
      // On wide screens the figure sits in the empty column under the topic rail;
      // on narrow ones it becomes a faint watermark behind the list.
      if (width >= 1024) {
        const cardsLeft = Math.max(24, (width - 1024) / 2 + 24) + 208;
        const half = Math.min((cardsLeft - 56) / 2, height * 0.22, 190);
        return [cardsLeft / 2 - 6 + px * half, height * 0.7 + py * half];
      }
      const half = Math.min(width * 0.36, height * 0.26);
      return [width / 2 + px * half, height * 0.56 + py * half];
    };

    const draw = () => {
      const wide = width >= 1024;
      const strength = wide ? 1 : 0.42;
      const reach = Math.hypot(width, height) * 0.62;
      const turn = easeInOut(progress);
      skyAngle = fromAngle + (toAngle - fromAngle) * turn;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';

      stars.forEach((star, i) => {
        const angle = star.angle + skyAngle;
        const homeX = width / 2 + Math.cos(angle) * star.radius * reach;
        const homeY = height / 2 + Math.sin(angle) * star.radius * reach;
        const point = shape?.points[i];
        const lastX = star.x;
        const lastY = star.y;
        // Stars that never join a figure simply ride the turning sky.
        if (!point && star.fromGlow === 0) {
          star.x = homeX;
          star.y = homeY;
          star.glow = 0;
        } else {
          const t = easeInOut(clamp01((progress - star.delay) / 0.62));
          const [toX, toY] = point ? vertex(point) : [homeX, homeY];
          const arc = Math.sin(t * Math.PI) * star.bend;
          star.x = star.fromX + (toX - star.fromX) * t - (toY - star.fromY) * arc;
          star.y = star.fromY + (toY - star.fromY) * t + (toX - star.fromX) * arc;
          star.glow = star.fromGlow + ((point ? 1 : 0) - star.fromGlow) * t;
        }

        const dimmed = star.alpha + (0.95 * strength - star.alpha) * star.glow;
        const color = star.glow > 0.5 && shape ? shape.tint : star.color;
        const size = star.size + (2 - star.size) * star.glow;
        const moved = Math.hypot(star.x - lastX, star.y - lastY);
        if (progress > 0 && progress < 1 && moved > 0.6 && moved < 160) {
          ctx.globalAlpha = dimmed * 0.5;
          ctx.strokeStyle = color;
          ctx.lineWidth = size;
          ctx.beginPath();
          ctx.moveTo(star.x - (star.x - lastX) * 2.2, star.y - (star.y - lastY) * 2.2);
          ctx.lineTo(star.x, star.y);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        if (star.glow > 0.02) {
          ctx.globalAlpha = 0.13 * star.glow * strength;
          ctx.beginPath();
          ctx.arc(star.x, star.y, size * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = dimmed;
        ctx.beginPath();
        ctx.arc(star.x, star.y, size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.lineWidth = 1;
      const fading = 1 - clamp01(progress / 0.2);
      if (previous && fading > 0) {
        ctx.globalAlpha = 0.4 * fading * strength;
        ctx.strokeStyle = previous.tint;
        ctx.beginPath();
        for (const [a, b] of previous.edges) {
          ctx.moveTo(...previousPoints[a]);
          ctx.lineTo(...previousPoints[b]);
        }
        ctx.stroke();
      }
      const drawn = clamp01((progress - 0.68) / 0.32);
      if (shape && drawn > 0) {
        ctx.globalAlpha = 0.4 * strength;
        ctx.strokeStyle = shape.tint;
        ctx.beginPath();
        shape.edges.forEach(([a, b], i, edges) => {
          const part = clamp01(drawn * edges.length - i);
          if (part === 0) return;
          const from = stars[a];
          const to = stars[b];
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
        });
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      progress = clamp01((now - startedAt) / DURATION);
      draw();
      rafId = progress < 1 ? requestAnimationFrame(tick) : 0;
    };

    showRef.current = (id) => {
      const next = id ? bookConstellations[id] ?? null : null;
      if (next === shape) return;
      previous = progress > 0.68 ? shape : null;
      previousPoints = stars.slice(0, shape?.points.length ?? 0).map((star) => [star.x, star.y]);
      for (const star of stars) {
        star.fromX = star.x;
        star.fromY = star.y;
        star.fromGlow = star.glow;
      }
      shape = next;
      fromAngle = skyAngle;
      if (id && next) toAngle = -bookOrder.indexOf(id) * SKY_TURN;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (reduceMotion) {
        progress = 1;
        draw();
        return;
      }
      progress = 0;
      startedAt = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    resize();
    window.addEventListener('resize', resize);

    return () => {
      showRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  useEffect(() => {
    showRef.current?.(active ? bookId : null);
  }, [active, bookId, reduceMotion]);

  return <canvas ref={canvasRef} className="reading-sky" data-active={active} />;
}
