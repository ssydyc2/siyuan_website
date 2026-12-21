import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import type { LayoutOutletContext } from '../components/Layout';

interface TimelineItem {
  period: string;
  title: string;
  company?: string;
  description: string;
}

const timelineData: TimelineItem[] = [
  {
    period: '2022 - Present',
    title: 'Software Engineer, Machine Learning',
    company: 'Meta Inc.',
    description: '',
  },
  {
    period: '2018 - 2022',
    title: 'Machine Learning Engineer',
    company: 'Snap Inc.',
    description: '',
  },
  {
    period: '2013 - 2018',
    title: 'Ph.D. in Operations Research\nM.S. in Computer Science',
    company: 'University of Southern California',
    description: 'Focused on theoretical optimization and algorithmic research',
  },
  {
    period: '2010 - 2013',
    title: 'M.A. in Mathematics',
    company: 'Indiana University Bloomington',
    description: 'Ph.D dropout',
  },
  {
    period: '2006 - 2010',
    title: 'B.S. in Mathematics and Applied Mathematics',
    company: 'University of Science and Technology of China',
    description: '',
  },
];

const railLabels = ['Summary', ...timelineData.map((item) => item.company ?? item.period)];

function TimelineEntry({
  item,
  isActive,
  entryRef,
  onActivate,
}: {
  item: TimelineItem;
  isActive: boolean;
  entryRef: (node: HTMLLIElement | null) => void;
  onActivate: () => void;
}) {
  return (
    <li ref={entryRef} className={`timeline-item ${isActive ? 'timeline-item--active' : ''}`}>
      <button
        type="button"
        className="timeline-item__hitbox"
        aria-label={`Highlight and center ${item.title.replace(/\n/g, ' ')} at ${item.company ?? item.period}`}
        aria-pressed={isActive}
        onClick={onActivate}
      />
      <p className="timeline-item__period">
        <span aria-hidden="true" className="timeline-item__marker" />
        {item.period}
      </p>
      <div className="min-w-0">
        <h3 className="timeline-item__title whitespace-pre-line font-serif text-[1.42rem] font-normal leading-snug">
          {item.title}
        </h3>
        {item.company && (
          <p className="mt-1 text-sm font-medium text-[var(--ink-muted)]">{item.company}</p>
        )}
        {item.description && (
          <p className="mt-3 max-w-[54ch] text-[0.95rem] leading-relaxed text-[var(--ink-muted)]">
            {item.description}
          </p>
        )}
      </div>
    </li>
  );
}

export default function Background() {
  const { aboutScrollProgress } = useOutletContext<LayoutOutletContext>();
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const reduceMotion = useReducedMotion() ?? false;

  const storyRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLElement | null>(null);
  const timelineRefs = useRef<Array<HTMLLIElement | null>>([]);

  const { scrollY } = useScroll();
  const { scrollYProgress } = useScroll({ target: storyRef, offset: ['start start', 'end end'] });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    aboutScrollProgress.set(latest);
  });

  useEffect(() => {
    aboutScrollProgress.set(scrollYProgress.get());
  }, [aboutScrollProgress, scrollYProgress]);

  const updateActiveStop = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (window.scrollY < 48) {
      setActiveStopIndex((current) => (current === 0 ? current : 0));
      return;
    }

    const scrolledToBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6;

    if (scrolledToBottom) {
      const last = timelineData.length;
      setActiveStopIndex((current) => (current === last ? current : last));
      return;
    }

    const focalLine = window.innerHeight * 0.48;
    const nodes: Array<HTMLElement | null> = [summaryRef.current, ...timelineRefs.current];
    let nextActiveIndex = 0;
    let shortestDistance = Number.POSITIVE_INFINITY;

    nodes.forEach((node, index) => {
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const nodeCenter = rect.top + rect.height / 2;
      const distance = Math.abs(nodeCenter - focalLine);
      if (distance < shortestDistance) {
        shortestDistance = distance;
        nextActiveIndex = index;
      }
    });

    setActiveStopIndex((current) => (current === nextActiveIndex ? current : nextActiveIndex));
  }, []);

  useMotionValueEvent(scrollY, 'change', updateActiveStop);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(updateActiveStop);
    window.addEventListener('resize', updateActiveStop);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', updateActiveStop);
    };
  }, [updateActiveStop]);

  const scrollToStop = useCallback(
    (stopIndex: number) => {
      setActiveStopIndex(stopIndex);
      if (stopIndex === 0) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }
      timelineRefs.current[stopIndex - 1]?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    },
    [reduceMotion],
  );

  return (
    <div ref={storyRef} className="about-story">
      {/* Minimal left-margin progress rail */}
      <nav className="lunar-rail" aria-label="About sections">
        <span aria-hidden="true" className="lunar-rail__line" />
        <ol className="lunar-rail__dots">
          {railLabels.map((label, idx) => {
            const isActive = activeStopIndex === idx;
            return (
              <li key={label}>
                <button
                  type="button"
                  className={`lunar-rail__dot ${isActive ? 'lunar-rail__dot--active' : ''}`}
                  aria-label={`Jump to ${label}`}
                  aria-current={isActive ? 'step' : undefined}
                  title={label}
                  onClick={() => scrollToStop(idx)}
                />
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Single unified scroll column combining About Me + continuous Experience timeline */}
      <div className="about-column">
        <motion.section
          ref={summaryRef}
          aria-labelledby="about-heading"
          className="about-summary"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="page-eyebrow about-eyebrow">Summary</p>
          <h1 id="about-heading" className="page-title mt-3">
            About Me
          </h1>
          <p className="page-lede mt-6">
            I earned my Ph.D. from the University of Southern California. I have 8 years of
            industry experience in machine learning, across models and infrastructure.
          </p>
          <p className="home-contact">
            <span className="page-eyebrow">Contact</span>
            <a href="mailto:ssydyc@gmail.com" className="text-link text-[0.95rem]">
              ssydyc@gmail.com
            </a>
          </p>
          <button
            type="button"
            className="about-scroll-hint"
            onClick={() => scrollToStop(1)}
          >
            <span>Scroll to explore</span>
            <span aria-hidden="true" className="about-scroll-hint__arrow">
              ↓
            </span>
          </button>
        </motion.section>

        <section aria-labelledby="experience-heading" className="about-experience">
          <h2 id="experience-heading" className="page-eyebrow about-eyebrow home-kicker">
            Experience
          </h2>
          <ol>
            {timelineData.map((item, index) => (
              <TimelineEntry
                key={item.period}
                item={item}
                isActive={activeStopIndex === index + 1}
                entryRef={(node) => {
                  timelineRefs.current[index] = node;
                }}
                onActivate={() => scrollToStop(index + 1)}
              />
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
