import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatch } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, type MotionValue } from 'motion/react';
import CosmicBackdrop, { type CosmicSceneMode } from './CosmicBackdrop';

export interface LayoutOutletContext {
  aboutScrollProgress: MotionValue<number>;
  setReadingBookId: (bookId: string | null) => void;
}

const navItems = [
  { to: '/', label: 'About Me', end: true },
  { to: '/reading-list', label: 'Reading List' },
  { to: '/blog', label: 'Blog' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion() ?? false;
  const aboutScrollProgress = useMotionValue(0);
  const [readingBookId, setReadingBookId] = useState<string | null>(null);

  const isAboutPage = useMatch('/') !== null;
  const matchReadingList = useMatch('/reading-list');
  const matchBooks = useMatch('/books');
  const isReadingPage = matchReadingList !== null || matchBooks !== null;
  const isBlogIndex = useMatch('/blog') !== null;
  const isLongFormPost = useMatch('/blog/abel-ruffini-backwards') !== null;

  const sceneMode: CosmicSceneMode = isAboutPage
    ? 'about'
    : isReadingPage
      ? 'reading'
      : isBlogIndex
        ? 'blog'
        : 'blog-detail';

  const containerWidth = isLongFormPost ? 'max-w-7xl' : isAboutPage ? 'max-w-6xl' : 'max-w-5xl';

  // Directional page entrance synchronized with the camera tilt:
  // Reading List camera tilts UP (content drifts gently down into view);
  // Blog camera tilts DOWN onto the Moon (content rises gently into view).
  const pageEnterOffsetY = sceneMode === 'reading' ? -14 : sceneMode === 'blog' || sceneMode === 'blog-detail' ? 16 : 10;

  const outletContext = useMemo<LayoutOutletContext>(
    () => ({ aboutScrollProgress, setReadingBookId }),
    [aboutScrollProgress],
  );

  return (
    <div className="layout-cosmic min-h-screen text-[var(--ink)]" data-scene={sceneMode}>
      <CosmicBackdrop
        scene={sceneMode}
        progress={aboutScrollProgress}
        reduceMotion={reduceMotion}
        readingBookId={readingBookId}
      />

      <header className="site-header">
        <div className={`mx-auto flex ${containerWidth} flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4`}>
          <Link
            to="/"
            aria-label="Go to homepage"
            className="group flex items-baseline gap-3"
          >
            <span className="font-serif text-xl tracking-tight text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
              Siyuan Song
            </span>
            <span lang="zh" className="font-zh text-sm text-[var(--ink-faint)]">
              宋思源
            </span>
          </Link>
          <nav
            className="site-nav order-2 -mx-6 flex w-[calc(100%+3rem)] gap-x-6 overflow-x-auto px-6 pb-1 sm:mx-0 sm:ml-auto sm:w-auto sm:gap-x-7 sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="site-nav__link shrink-0 whitespace-nowrap">
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main
        className={`site-main mx-auto px-6 ${isAboutPage ? 'pb-16 pt-8 sm:pt-12' : 'pb-24 pt-14 sm:pt-20'} ${containerWidth}`}
      >
        <motion.div
          key={pathname}
          initial={reduceMotion ? false : { opacity: 0, y: pageEnterOffsetY }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet context={outletContext} />
        </motion.div>
      </main>
    </div>
  );
}
