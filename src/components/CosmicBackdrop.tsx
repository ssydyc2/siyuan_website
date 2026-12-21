import { useMemo } from 'react';
import type { MotionValue } from 'motion/react';
import LunarScrollCanvas from './about/LunarScrollCanvas';

export type CosmicSceneMode = 'about' | 'reading' | 'blog' | 'blog-detail';

interface CosmicBackdropProps {
  scene: CosmicSceneMode;
  progress: MotionValue<number>;
  reduceMotion: boolean;
}

function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Static twilight-indigo starfield canopy mounted directly above the lunar canvas.
 * When navigating to Reading List, the camera smoothly tilts UP into this starry sky
 * with zero ongoing animation so reading stays calm and crisp.
 */
function StarfieldCanopy() {
  const { dots, sparkles } = useMemo(() => {
    const rand = createSeededRandom(202612);
    const palette = ['#f5f3ec', '#d6e3ff', '#f7dfb0', '#b8ceff'];

    const starDots = Array.from({ length: 150 }, (_, idx) => ({
      id: idx,
      x: +(rand() * 1600).toFixed(1),
      y: +(rand() * 1000).toFixed(1),
      r: +(0.65 + Math.pow(rand(), 2.2) * 1.65).toFixed(2),
      opacity: +(0.25 + rand() * 0.65).toFixed(2),
      fill: palette[Math.floor(rand() * palette.length)],
    }));

    const starSparkles = [
      { x: 260, y: 210, size: 4.5, fill: '#fff3d6', opacity: 0.72 },
      { x: 520, y: 145, size: 3.4, fill: '#dce8ff', opacity: 0.58 },
      { x: 840, y: 240, size: 4.0, fill: '#ffecc2', opacity: 0.65 },
      { x: 1120, y: 170, size: 5.2, fill: '#fff4da', opacity: 0.82 },
      { x: 1380, y: 280, size: 4.2, fill: '#d6e5ff', opacity: 0.68 },
      { x: 185, y: 470, size: 3.4, fill: '#e0eaff', opacity: 0.52 },
      { x: 670, y: 410, size: 3.8, fill: '#ffedc7', opacity: 0.62 },
      { x: 980, y: 495, size: 4.8, fill: '#fff5df', opacity: 0.76 },
      { x: 1290, y: 445, size: 3.6, fill: '#d8e6ff', opacity: 0.64 },
      { x: 1465, y: 585, size: 4.4, fill: '#ffeec9', opacity: 0.7 },
      { x: 410, y: 650, size: 4.0, fill: '#fff1d1', opacity: 0.6 },
      { x: 760, y: 720, size: 3.5, fill: '#d8e6ff', opacity: 0.56 },
      { x: 1185, y: 710, size: 4.8, fill: '#fff4da', opacity: 0.78 },
      { x: 1410, y: 815, size: 3.8, fill: '#dce8ff', opacity: 0.65 },
    ];

    return { dots: starDots, sparkles: starSparkles };
  }, []);

  return (
    <div className="cosmic-starfield" aria-hidden="true">
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="cosmic-starfield__svg">
        <defs>
          <radialGradient id="cosmic-nebula-left" cx="22%" cy="32%" r="58%">
            <stop offset="0%" stopColor="#262c59" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#151b38" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#090e1e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cosmic-nebula-right" cx="80%" cy="62%" r="50%">
            <stop offset="0%" stopColor="#1e3159" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#121c38" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#090e1e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cosmic-sparkle-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#fff4d6" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1600" height="1000" fill="url(#cosmic-nebula-left)" />
        <rect width="1600" height="1000" fill="url(#cosmic-nebula-right)" />

        <g>
          {dots.map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r={s.r} fill={s.fill} opacity={s.opacity} />
          ))}
        </g>

        <g>
          {sparkles.map((sp, idx) => (
            <g key={idx} transform={`translate(${sp.x} ${sp.y})`} opacity={sp.opacity}>
              <circle r={sp.size * 1.45} fill="url(#cosmic-sparkle-glow)" />
              <path
                d={`M 0 ${-sp.size} Q ${sp.size * 0.16} ${-sp.size * 0.16} ${sp.size} 0 Q ${sp.size * 0.16} ${sp.size * 0.16} 0 ${sp.size} Q ${-sp.size * 0.16} ${sp.size * 0.16} ${-sp.size} 0 Q ${-sp.size * 0.16} ${-sp.size * 0.16} 0 ${-sp.size} Z`}
                fill={sp.fill}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

/**
 * Persistent full-viewport cosmic backdrop that smoothly pans the camera between routes:
 * - About Me: full lunar horizon with scroll-driven walking astronaut
 * - Reading List: camera tilts UP into the calm starry twilight sky
 * - Blog / Blog Detail: camera tilts DOWN-RIGHT onto the sculpted Moon surface
 */
export default function CosmicBackdrop({ scene, progress, reduceMotion }: CosmicBackdropProps) {
  return (
    <div className="cosmic-backdrop" data-scene={scene} aria-hidden="true">
      <div className="cosmic-rig" data-scene={scene}>
        <StarfieldCanopy />
        <LunarScrollCanvas progress={progress} reduceMotion={reduceMotion} active={scene === 'about'} />
      </div>
      <div className="cosmic-veil" data-scene={scene} />
    </div>
  );
}
