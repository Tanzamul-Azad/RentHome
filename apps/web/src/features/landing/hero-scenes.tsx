'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LandingDictionary } from '@/i18n/dictionary';
import { drawFront } from './hero-clip';

/**
 * Where people in Dhaka really live, in order. Each picture is cut into a sky and the buildings in
 * front of it. The first is also a clip: once it has loaded, the city moves.
 */
const scenes = ['city', 'monsoon', 'dusk'] as const;
type Scene = (typeof scenes)[number];

const HOLD = 7000;
/** The motto needs this long to sink behind the skyline (hero.css: --sink). */
const SINK = 800;
/** Then the city changes, and the motto rises again a little before the new one is fully there. */
const TURN = 500;

function Layer({ scene, part, on }: { scene: Scene; part: 'sky' | 'roofs'; on: boolean }) {
  const first = scene === scenes[0];
  const src = `/landing/hero/${scene}-${part}`;
  return (
    <picture className="hero-scene" data-scene={scene} data-on={on || undefined}>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`${src}-tall.webp`} />
      <img
        className={`hero-${part}`}
        src={`${src}-wide.webp`}
        fetchPriority={first ? 'high' : 'low'}
        alt=""
      />
    </picture>
  );
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Plays the clip to its end. False when the browser will not play it. */
async function played(clip: HTMLVideoElement) {
  try {
    await clip.play();
  } catch {
    return false;
  }
  if (!clip.ended) {
    await new Promise((resolve) => clip.addEventListener('ended', resolve, { once: true }));
  }
  return true;
}

/**
 * The motto stands behind Dhaka's buildings. Every few seconds it sets behind the skyline, the
 * city changes, and it rises from behind the next one. The clip and the other photos load after
 * the page does; with reduced motion or Save-Data the first picture simply stays.
 */
export function HeroScenes({
  line1,
  line2,
  t,
}: {
  line1: string;
  line2: string;
  t: LandingDictionary['landing']['hero']['scenes'];
}) {
  const frame = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState(0);
  const [loaded, setLoaded] = useState(1);
  const [down, setDown] = useState(false);
  const [turns, setTurns] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const [moves, setMoves] = useState(false);
  const scene = scenes[at] ?? scenes[0];

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (connection?.saveData) return;
    let idle = 0;
    const start = () => {
      idle = window.setTimeout(() => setTurns(!calm.matches), 1200);
    };
    const onCalm = () => setTurns(!calm.matches);
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    calm.addEventListener('change', onCalm);
    return () => {
      clearTimeout(idle);
      window.removeEventListener('load', start);
      calm.removeEventListener('change', onCalm);
    };
  }, []);

  useEffect(() => {
    if (!frame.current) return;
    let inView = true;
    const update = () => setSeen(inView && !document.hidden);
    const watch = new IntersectionObserver(
      ([entry]) => {
        inView = (entry?.intersectionRatio ?? 0) > 0.5;
        update();
      },
      { threshold: [0, 0.5, 1] },
    );
    watch.observe(frame.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      watch.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    const video = clip.current;
    if (!turns || !video || !front.current) return;
    const buildings = drawFront(video, front.current);
    if (!buildings) return;
    const tall = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const ready = () => {
      buildings.draw();
      setMoves(true);
    };
    video.addEventListener('canplaythrough', ready, { once: true });
    video.src = `/landing/hero/city-${tall ? 'tall' : 'wide'}.mp4`;
    return () => {
      buildings.stop();
      video.removeEventListener('canplaythrough', ready);
      video.removeAttribute('src');
      setMoves(false);
    };
  }, [turns]);

  useEffect(() => {
    if (!turns || paused || !seen) return;
    const next = (at + 1) % scenes.length;
    const video = at === 0 && moves ? clip.current : null;
    let alive = true;
    void (async () => {
      setLoaded((count) => Math.max(count, next + 1));
      if (!video || !(await played(video))) await wait(HOLD);
      if (!alive) return;
      const photos = frame.current?.querySelectorAll<HTMLImageElement>(
        `[data-scene="${scenes[next]}"] img`,
      );
      try {
        await Promise.all(Array.from(photos ?? [], (photo) => photo.decode()));
      } catch {
        return; // The photo did not arrive: this scene stays.
      }
      if (!alive) return;
      setDown(true);
      await wait(SINK);
      if (alive) setAt(next);
    })();
    return () => {
      alive = false;
      video?.pause();
      setDown(false);
    };
  }, [at, turns, paused, seen, moves]);

  // Back to its first frame once the next picture covers it
  useEffect(() => {
    if (at === 0) return;
    const timer = setTimeout(() => {
      if (clip.current?.ended) clip.current.currentTime = 0;
    }, 1500);
    return () => clearTimeout(timer);
  }, [at]);

  // Rises again once the new city is there
  const [risen, setRisen] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setRisen(at), TURN);
    return () => clearTimeout(timer);
  }, [at]);

  const [first, ...rest] = line2.split(' ');
  const layers = (part: 'sky' | 'roofs') =>
    scenes
      .slice(0, loaded)
      .map((name) => <Layer key={name} scene={name} part={part} on={name === scene} />);
  const clipOn = (moves && scene === 'city') || undefined;
  return (
    <div className="hero-frame" ref={frame} data-moves={clipOn}>
      {layers('sky')}
      <div className="hero-scene hero-clip" data-scene="city" data-on={clipOn} aria-hidden="true">
        <video ref={clip} muted playsInline preload="auto" />
      </div>
      <div className="hero-dim" data-scene={scene} />
      <h1 className="hero-h" data-scene={scene} data-down={down || risen !== at || undefined}>
        <span className="hero-rise">
          <span className="hero-l">{line1}</span>{' '}
          <span className="hero-l hero-l2">
            <span>{first}</span> <span>{rest.join(' ')}</span>
          </span>
        </span>
      </h1>
      {layers('roofs')}
      <div className="hero-scene hero-clip" data-scene="city" data-on={clipOn} aria-hidden="true">
        <canvas ref={front} />
      </div>
      <div className="hero-dusk" />
      <p className="hero-place">
        <span key={scene}>{t.places[scene]}</span>
        {turns && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? t.play : t.pause}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
      </p>
    </div>
  );
}
