import { useMemo } from 'react';
import type { MotionValue } from 'motion/react';
import { createSeededRandom } from '../lib/random';
import LunarScrollCanvas from './about/LunarScrollCanvas';
import BlogMoonScene from './scenes/BlogMoonScene';
import ReadingSky from './scenes/ReadingSky';

export type CosmicSceneMode = 'about' | 'reading' | 'blog' | 'blog-detail';

interface CosmicBackdropProps {
  scene: CosmicSceneMode;
  progress: MotionValue<number>;
  reduceMotion: boolean;
  /** Book in focus on the Reading List, which picks the constellation. */
  readingBookId: string | null;
}

/**
 * Static twilight-indigo starfield canopy mounted directly above the lunar canvas.
 * When navigating to Reading List, the camera smoothly tilts UP into this starry sky
 * and ReadingSky draws the moving stars in front of it.
 */
function StarfieldCanopy() {
  const dots = useMemo(() => {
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

    return starDots;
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
        </defs>

        <rect width="1600" height="1000" fill="url(#cosmic-nebula-left)" />
        <rect width="1600" height="1000" fill="url(#cosmic-nebula-right)" />

        <g>
          {dots.map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r={s.r} fill={s.fill} opacity={s.opacity} />
          ))}
        </g>
      </svg>
    </div>
  );
}

/**
 * Persistent full-viewport cosmic backdrop that smoothly pans the camera between routes:
 * - About Me: full lunar horizon with scroll-driven walking astronaut
 * - Reading List: camera tilts UP into a starry sky that regroups for each book
 * - Blog / Blog Detail: camera drops to a lunar surface with an Earth that turns on scroll
 */
export default function CosmicBackdrop({ scene, progress, reduceMotion, readingBookId }: CosmicBackdropProps) {
  return (
    <div className="cosmic-backdrop" data-scene={scene} aria-hidden="true">
      <div className="cosmic-rig" data-scene={scene}>
        <StarfieldCanopy />
        <LunarScrollCanvas progress={progress} reduceMotion={reduceMotion} active={scene === 'about'} />
      </div>
      <BlogMoonScene active={scene === 'blog' || scene === 'blog-detail'} reduceMotion={reduceMotion} />
      <div className="cosmic-veil" data-scene={scene} />
      <ReadingSky bookId={readingBookId} active={scene === 'reading'} reduceMotion={reduceMotion} />
    </div>
  );
}
