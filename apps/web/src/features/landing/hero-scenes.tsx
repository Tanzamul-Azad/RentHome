'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LandingDictionary } from '@/i18n/dictionary';
import { useClip } from './hero-clip';

/**
 * The skylines of Dhaka, in order, one for each problem the site solves. Each is a first frame cut
 * into a sky and the buildings in front of it, and a clip: once that has loaded, the city moves.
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

/** The moving picture, or the buildings in front of it, exactly over the still one. */
function Clip({ scene, on, children }: { scene: Scene; on: boolean; children: ReactNode }) {
  return (
    <div
      className="hero-scene hero-clip"
      data-scene={scene}
      data-on={on || undefined}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}

const filmOf = (frame: HTMLElement | null, scene: Scene) =>
  frame?.querySelector<HTMLVideoElement>(`[data-scene="${scene}"] video`);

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
 * What we solve, standing behind Dhaka's buildings. Every few seconds the words set behind the
 * skyline, the city changes, and the next answer rises. Each clip loads when its turn is near;
 * with reduced motion or Save-Data the first scene simply stays.
 */
export function HeroScenes({
  t,
  live,
  search,
}: {
  t: LandingDictionary['landing']['hero']['scenes'];
  /** What is vacant now, and the search: they stay while the scenes change. */
  live: ReactNode;
  search: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [loaded, setLoaded] = useState(1);
  const [down, setDown] = useState(false);
  const [turns, setTurns] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const scene = scenes[at] ?? scenes[0];
  const [cityVideo, cityFront, cityMoves] = useClip('city', turns);
  const [monsoonVideo, monsoonFront, monsoonMoves] = useClip('monsoon', turns && loaded > 1);
  const [duskVideo, duskFront, duskMoves] = useClip('dusk', turns && loaded > 2);
  const moves = { city: cityMoves, monsoon: monsoonMoves, dusk: duskMoves }[scene];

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
    if (!turns || paused || !seen) return;
    const next = (at + 1) % scenes.length;
    const film = moves ? filmOf(frame.current, scene) : null;
    let alive = true;
    void (async () => {
      setLoaded((count) => Math.max(count, next + 1));
      if (!film || !(await played(film))) await wait(HOLD);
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
      film?.pause();
      setDown(false);
    };
  }, [at, scene, turns, paused, seen, moves]);

  // Back to its first frame once the next picture covers it
  useEffect(() => {
    const film = filmOf(frame.current, scene);
    return () => {
      setTimeout(() => {
        if (film?.ended) film.currentTime = 0;
      }, 1500);
    };
  }, [scene]);

  // Rises again once the new city is there
  const [risen, setRisen] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setRisen(at), TURN);
    return () => clearTimeout(timer);
  }, [at]);

  const layers = (part: 'sky' | 'roofs') =>
    scenes
      .slice(0, loaded)
      .map((name) => <Layer key={name} scene={name} part={part} on={name === scene} />);
  const playing = moves ? scene : null;
  const words = t.words[scene];
  return (
    <>
      <div className="hero-frame" ref={frame} data-moves={moves || undefined}>
        {layers('sky')}
        <Clip scene="city" on={playing === 'city'}>
          <video ref={cityVideo} muted playsInline preload="auto" />
        </Clip>
        <Clip scene="monsoon" on={playing === 'monsoon'}>
          <video ref={monsoonVideo} muted playsInline preload="auto" />
        </Clip>
        <Clip scene="dusk" on={playing === 'dusk'}>
          <video ref={duskVideo} muted playsInline preload="auto" />
        </Clip>
        <div className="hero-dim" data-scene={scene} />
        <h1 className="hero-h" data-scene={scene} data-down={down || risen !== at || undefined}>
          <span className="sr-only">
            {t.words.city.line1} {t.words.city.line2}
          </span>
          <span className="hero-rise" aria-hidden="true">
            <span className="hero-l">{words.line1}</span>
            <span className="hero-l">{words.line2}</span>
          </span>
        </h1>
        {layers('roofs')}
        <Clip scene="city" on={playing === 'city'}>
          <canvas ref={cityFront} />
        </Clip>
        <Clip scene="monsoon" on={playing === 'monsoon'}>
          <canvas ref={monsoonFront} />
        </Clip>
        <Clip scene="dusk" on={playing === 'dusk'}>
          <canvas ref={duskFront} />
        </Clip>
        <div className="hero-dusk" />
        {turns && (
          <button
            type="button"
            className="hero-pause"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? t.play : t.pause}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="hero-copy wrap">
        {live}
        <div className="hero-body">
          {scenes.map((name) => (
            <p key={name} data-on={name === scene || undefined}>
              {t.words[name].body}
            </p>
          ))}
        </div>
        {search}
      </div>
    </>
  );
}
