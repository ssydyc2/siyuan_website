import { useEffect, useRef } from 'react';
import { createEarthTexture } from './earthTexture';
import { createGlQuad } from './glQuad';
import { EARTH_FRAGMENT, MOON_FRAGMENT } from './shaders';

interface BlogMoonSceneProps {
  active: boolean;
  reduceMotion: boolean;
}

/** Radians of spin per scrolled pixel: a full turn takes about 1,800px. */
const SPIN_PER_PIXEL = 0.0035;
/** Limits jumps such as route changes and anchor links to a gentle nudge. */
const MAX_SCROLL_STEP = 500;
/** Opens with the Atlantic facing the viewer. */
const START_ANGLE = 0.5;

function drawMoon(canvas: HTMLCanvasElement) {
  const quad = createGlQuad(canvas, MOON_FRAGMENT);
  if (!quad) return null;
  const ball = quad.uniform('uBall');
  const draw = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(window.innerWidth * dpr);
    const height = Math.round(window.innerHeight * dpr);
    const narrow = window.innerWidth < 900;
    const radius = narrow ? Math.max(width * 1.15, height * 0.6) : width * 0.86;
    const horizon = height * (narrow ? 0.3 : 0.37);
    quad.gl.uniform3f(ball, width * 0.7, horizon - radius, radius);
    quad.draw(width, height);
  };
  return { draw, dispose: quad.dispose };
}

function drawEarth(canvas: HTMLCanvasElement) {
  const quad = createGlQuad(canvas, EARTH_FRAGMENT);
  if (!quad) return null;
  const { gl } = quad;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, createEarthTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const angleUniform = quad.uniform('uAngle');
  const draw = (angle: number) => {
    const size = Math.max(1, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2)));
    gl.uniform1f(angleUniform, angle);
    quad.draw(size, size);
  };
  return {
    draw,
    dispose: () => {
      gl.deleteTexture(texture);
      quad.dispose();
    },
  };
}

/** Lunar surface with an Earth overhead that turns as the page scrolls. */
export default function BlogMoonScene({ active, reduceMotion }: BlogMoonSceneProps) {
  const moonRef = useRef<HTMLCanvasElement>(null);
  const earthRef = useRef<HTMLCanvasElement>(null);

  // Kept across visits so the globe resumes where it stopped.
  const angleRef = useRef(START_ANGLE);

  useEffect(() => {
    if (!active || !moonRef.current || !earthRef.current) return;
    const moon = drawMoon(moonRef.current);
    const earth = drawEarth(earthRef.current);
    let target = angleRef.current;
    let lastScroll = window.scrollY;
    let lastTime = 0;
    let rafId = 0;

    const redraw = () => {
      moon?.draw();
      earth?.draw(angleRef.current);
    };
    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      angleRef.current += (target - angleRef.current) * (1 - Math.exp(-5 * dt));
      const settled = Math.abs(target - angleRef.current) < 0.0008;
      if (settled) angleRef.current = target;
      earth?.draw(angleRef.current);
      rafId = settled ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const step = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      target += Math.max(-MAX_SCROLL_STEP, Math.min(MAX_SCROLL_STEP, step)) * SPIN_PER_PIXEL;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    redraw();
    window.addEventListener('resize', redraw);
    if (!reduceMotion) window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', redraw);
      window.removeEventListener('scroll', onScroll);
      moon?.dispose();
      earth?.dispose();
    };
  }, [active, reduceMotion]);

  return (
    <div className="blog-scene" data-active={active}>
      <canvas ref={earthRef} className="blog-scene__earth" />
      <canvas ref={moonRef} className="blog-scene__moon" />
    </div>
  );
}
