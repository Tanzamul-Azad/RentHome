'use client';

import type { gsap as GsapType } from 'gsap';
import { useEffect } from 'react';
import { fill, formatDhakaTime, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { LandingMap, MapText } from './landing-map';
import { commuteMinutes, heroFiles, scenePhotos, unsplash } from './landing-media';

export interface LandingMotionText extends MapText {
  kinds: string[];
}

interface LandingMotionProps {
  locale: Locale;
  text: LandingMotionText;
  /** Free places per area, in areaIds order. */
  vacant: number[];
}

type Connection = { saveData?: boolean; effectiveType?: string };
interface Projected {
  x: number;
  y: number;
}
interface Frame {
  vacant: Projected[];
  room: Projected;
  cost: Projected;
}

/** The lit window, in photo coordinates (city photo 1600x1151), and the room details (room photo 1600x1266). */
const WIN = { u0: 0.629, v0: 0.396, u1: 0.742, v1: 0.543 };
const ROOM_PINS = { a: [0.3, 0.34], b: [0.66, 0.62], c: [0.16, 0.5] } as const;

/** Maps photo fractions through object-fit: cover to percentages of the box. */
function coverMap(bw: number, bh: number, nw: number, nh: number, px = 0.5, py = 0.5) {
  const k = Math.max(bw / nw, bh / nh);
  const iw = nw * k;
  const ih = nh * k;
  const ox = (bw - iw) * px;
  const oy = (bh - ih) * py;
  return (u: number, v: number): [number, number] => [
    ((ox + u * iw) / bw) * 100,
    ((oy + v * ih) / bh) * 100,
  ];
}

/**
 * Everything the prototype's scripts did (shared.js, loading.js and the page script of v4-blend.html), in one
 * effect: media, the live Dhaka clock, the search tabs, FAQ, campus and budget controls, the map, the 3D
 * building and the scroll story. GSAP, Lenis, MapLibre and three load after first paint. Reduced motion and
 * Save-Data get every section at rest, with no video, WebGL or smooth scroll. All of it is undone on unmount,
 * so the rest of the app never inherits the landing's classes, listeners or scroll triggers.
 */
export function LandingMotion({ locale, text, vacant }: LandingMotionProps) {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>(`.landing[lang="${locale}"]`);
    if (!page) return;
    const root = document.documentElement;
    const disposers: (() => void)[] = [];
    let alive = true;
    const byId = <T extends HTMLElement = HTMLElement>(id: string) =>
      page.querySelector<T>(`#${id}`);
    const on = (target: EventTarget, type: string, fn: EventListener) => {
      target.addEventListener(type, fn);
      disposers.push(() => target.removeEventListener(type, fn));
    };
    const observe = (
      el: Element | null,
      cb: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) => {
      if (!el) return null;
      const io = new IntersectionObserver(cb, options);
      io.observe(el);
      disposers.push(() => io.disconnect());
      return io;
    };
    const added = new Set<string>();
    const flag = (name: string) => {
      if (!alive) return;
      root.classList.add(name);
      added.add(name);
    };
    const number = (n: number) => formatNumber(n, locale);
    const taka = (n: number) => formatTaka(Math.round(n), locale);

    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(hover: none)').matches;
    const calm = reduce || !!connection?.saveData;
    const small = innerWidth < 860;
    const webgl = 'WebGLRenderingContext' in window;
    if (calm) flag('no-motion');
    if (touch) flag('touch');

    // Preloader (first landing visit in a session only; the inline gate decided before paint)
    let release: () => void = () => undefined;
    const ready = new Promise<void>((resolve) => (release = resolve));
    const heroVid = byId<HTMLVideoElement>('heroVid');
    if (root.classList.contains('pl-on')) {
      const started = performance.now();
      const bar = page.querySelector<HTMLElement>('.pl-bar b');
      let finished = false;
      const finish = () => {
        if (finished || !alive) return;
        finished = true;
        bar?.style.setProperty('--p', '1');
        const timer = setTimeout(
          () => {
            flag('pl-done');
            try {
              sessionStorage.setItem('rah-seen', '1');
            } catch {
              // Private mode: the preloader simply shows again next visit.
            }
            release();
          },
          Math.max(0, 450 - (performance.now() - started)) + 180,
        );
        disposers.push(() => clearTimeout(timer));
      };
      const tasks = [
        document.fonts.ready,
        new Promise<void>((resolve) => {
          if (!heroVid || calm || heroVid.readyState >= 2) return resolve();
          heroVid.addEventListener('loadeddata', () => resolve(), { once: true });
          heroVid.addEventListener('error', () => resolve(), { once: true });
        }),
      ];
      let done = 0;
      tasks.forEach((task) =>
        task.then(() => bar?.style.setProperty('--p', (++done / tasks.length).toFixed(3))),
      );
      void Promise.all(tasks).then(finish);
      const cap = setTimeout(finish, 1600);
      disposers.push(() => clearTimeout(cap));
    } else release();

    // Hero video: the smallest file that is sharp for this screen (cover-cropped 16:9), one step down on slow links
    const stage = byId('stageIn');
    if (heroVid && stage) {
      const box = stage.getBoundingClientRect();
      const need =
        Math.max(box.width, (box.height * 16) / 9) * Math.min(devicePixelRatio || 1, small ? 3 : 2);
      const files = heroFiles.filter(([width]) => width <= (small ? 1920 : 2560));
      let pick = files.findIndex(([width]) => width >= need * 0.9);
      if (pick < 0) pick = files.length - 1;
      if (/(^|-)2g|3g/.test(connection?.effectiveType ?? '')) pick = Math.max(0, pick - 1);
      const file = files[pick];
      if (!calm && file) {
        on(heroVid, 'playing', () => heroVid.classList.add('playing'));
        on(heroVid, 'error', () => heroVid.classList.remove('playing'));
        heroVid.src = file[1];
      }
    }

    // The dateline shows the real time in Dhaka
    const clock = byId('dhakaNow');
    const tick = () => {
      if (clock) clock.textContent = formatDhakaTime(new Date(), locale);
    };
    tick();
    const clockTimer = setInterval(tick, 30_000);
    disposers.push(() => clearInterval(clockTimer));

    // Scene photos
    const setSrc = (id: string, photo: string, width: number) => {
      const img = byId<HTMLImageElement>(id);
      if (img) img.src = unsplash(photo, width);
    };
    setSrc('i1', scenePhotos.statementA, 300);
    setSrc('i2', scenePhotos.statementB, 300);
    setSrc('winCity', scenePhotos.windowCity, 2000);
    setSrc('winRoom', scenePhotos.windowRoom, 2000);
    setSrc('howImg', scenePhotos.howFallback, 1000);

    // Window: mask, glow, zoom origin and room tags land on the same photo spot at any screen size
    const win = byId('win');
    const placeWin = () => {
      const city = byId<HTMLImageElement>('winCity');
      const mask = byId('winMask');
      const glow = byId('winGlow');
      const cityWrap = byId('winCityW');
      const lights = byId('winLights');
      if (!win || !city || !mask || !glow || !cityWrap || !lights) return;
      const bw = win.clientWidth;
      const bh = win.clientHeight;
      if (!bw) return;
      const fx = (WIN.u0 + WIN.u1) / 2;
      const fy = (WIN.v0 + WIN.v1) / 2;
      city.style.objectPosition = `${fx * 100}% ${fy * 100}%`;
      const m = coverMap(bw, bh, 1600, 1151, fx, fy);
      const [l, t] = m(WIN.u0, WIN.v0);
      const [r, b] = m(WIN.u1, WIN.v1);
      mask.style.clipPath = `inset(${t}% ${100 - r}% ${100 - b}% ${l}% round 3px)`;
      Object.assign(glow.style, {
        left: `${l}%`,
        top: `${t}%`,
        width: `${r - l}%`,
        height: `${b - t}%`,
      });
      cityWrap.style.transformOrigin =
        city.style.transformOrigin = `${(l + r) / 2}% ${(t + b) / 2}%`;
      const du = 0.125;
      const dv = 0.207;
      const ww = WIN.u1 - WIN.u0;
      const wh = WIN.v1 - WIN.v0;
      lights.replaceChildren(
        ...[
          [-2, 0, 0],
          [1, -1, 2.6],
          [-3, 1, 4.8],
          [-1, -1, 6.4],
          [2, 1, 1.4],
        ].map(([cx = 0, cy = 0, delay = 0]) => {
          const [a, b2] = m(WIN.u0 + cx * du, WIN.v0 + cy * dv);
          const [c, e] = m(WIN.u0 + cx * du + ww, WIN.v0 + cy * dv + wh);
          const light = document.createElement('i');
          light.className = 'wl';
          Object.assign(light.style, {
            left: `${a}%`,
            top: `${b2}%`,
            width: `${c - a}%`,
            height: `${e - b2}%`,
            animationDelay: `${delay}s`,
          });
          return light;
        }),
      );
      const roomMap = coverMap(bw, bh, 1600, 1266);
      for (const [key, [u, v]] of Object.entries(ROOM_PINS)) {
        const el = page.querySelector<HTMLElement>(`.pin-${key}`);
        if (!el) continue;
        const [x, y] = roomMap(u, v);
        el.style.left = `${Math.min(Math.max(x, 4), 100 - ((el.offsetWidth + 16) / bw) * 100)}%`;
        el.style.top = `${Math.min(Math.max(y, 22), 72)}%`;
      }
    };
    placeWin();
    on(window, 'resize', placeWin);
    const motes = byId('motes');
    motes?.replaceChildren(
      ...Array.from({ length: 14 }, (_, i) => {
        const mote = document.createElement('i');
        mote.className = 'mote';
        mote.style.cssText = `left:${20 + ((i * 37) % 55)}%;top:${35 + ((i * 23) % 45)}%;--d:${10 + (i % 5) * 2.5}s;--l:${-(i * 1.7)}s;--x:${(i % 2 ? 1 : -1) * (20 + ((i * 13) % 50))}px`;
        return mote;
      }),
    );
    observe(win, ([entry]) => win?.classList.toggle('live', !!entry?.isIntersecting));

    // Budget: rent plus bills plus two months' advance
    const rent = byId<HTMLInputElement>('rent');
    const total = byId('total');
    const kind = byId('kind');
    const shown = { v: 18600 };
    let gsapRef: typeof GsapType | null = null;
    const updateBudget = () => {
      if (!rent || !total) return;
      const r = Number(rent.value);
      const bills = 1200;
      const advance = r * 2;
      const sum = r + bills + advance;
      const max = 30000;
      rent.style.setProperty('--p', `${((r - 3000) / 12000) * 100}%`);
      const set = (id: string, value: string) => {
        const el = byId(id);
        if (el) el.textContent = value;
      };
      set('v1', taka(r));
      set('v2', taka(bills));
      set('v3', taka(advance));
      byId('b1')?.style.setProperty('--w', String(r / max));
      byId('b2')?.style.setProperty('--w', String(bills / max));
      byId('b3')?.style.setProperty('--w', String(advance / max));
      if (gsapRef && !calm)
        gsapRef.to(shown, {
          v: sum,
          duration: 0.32,
          ease: 'power3.out',
          onUpdate: () => (total.textContent = taka(shown.v)),
        });
      else total.textContent = taka((shown.v = sum));
      if (kind) kind.textContent = text.kinds[r < 6500 ? 0 : r < 10000 ? 1 : 2] ?? '';
    };
    if (rent) on(rent, 'input', updateBudget);
    updateBudget();

    // Page tint follows the section in the middle of the screen
    const tintLayers = [...page.querySelectorAll<HTMLElement>('.tints i')];
    const tintObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const tint = (entry.target as HTMLElement).dataset.tint;
          tintLayers.forEach((layer) => layer.classList.toggle('on', layer.dataset.tint === tint));
        }),
      { rootMargin: '-50% 0px -50% 0px' },
    );
    page
      .querySelectorAll('[data-tint]')
      .forEach((el) => !el.closest('.tints') && tintObserver.observe(el));
    disposers.push(() => tintObserver.disconnect());

    // Skeletons: media boxes shimmer until their image arrives
    const skeleton = () =>
      page.querySelectorAll('img').forEach((img) => {
        if (img.closest('.preloader, .tints, .hero, nav, footer, .maplibregl-map, #deckEl, #phone'))
          return;
        if (!img.getAttribute('src') || (img.complete && img.naturalWidth)) return;
        const box = img.parentElement;
        if (!box) return;
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        box.classList.add('sk');
        img.addEventListener(
          'load',
          () => (box.classList.remove('sk'), img.classList.add('sk-in')),
          { once: true },
        );
        img.addEventListener('error', () => box.classList.remove('sk'), { once: true });
      });
    skeleton();

    // Campus and area choices: commute minutes and the map's route follow them
    const selection = { campus: 0, area: 0 };
    let mapApi: LandingMap | null = null;
    const setMinutes = () =>
      page.querySelectorAll<HTMLElement>('[data-min]').forEach((el, k) => {
        el.textContent = fill(text.minutes, {
          n: number(commuteMinutes[selection.campus]?.[k] ?? 0),
        });
      });
    const choose = (
      group: HTMLElement | null,
      selector: string,
      pick: (button: HTMLElement) => void,
    ) => {
      if (!group) return;
      on(group, 'click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>(selector);
        if (!button) return;
        group.querySelectorAll<HTMLElement>(selector).forEach((b) => {
          b.classList.toggle('on', b === button);
          b.setAttribute('aria-pressed', String(b === button));
        });
        pick(button);
        mapApi?.update(true);
      });
    };
    choose(byId('campus'), 'button', (button) => {
      selection.campus = Number(button.dataset.c);
      setMinutes();
    });
    choose(byId('areaList'), '.hl-row', (button) => {
      selection.area = Number(button.dataset.i);
    });

    // Map: loaded when the reader gets close, never on Save-Data or without WebGL
    const mapCard = byId('mapCard');
    const mapEl = byId('map');
    if (calm || !webgl) flag('no-map');
    else {
      const io = observe(
        mapCard,
        ([entry]) => {
          if (!entry?.isIntersecting || !mapEl || !mapCard) return;
          io?.disconnect();
          const landingStyle = getComputedStyle(page);
          void Promise.all([import('./landing-map'), import('gsap')])
            .then(([{ mountLandingMap }, { gsap }]) =>
              mountLandingMap({
                container: mapEl,
                stage: mapCard,
                locale,
                text,
                vacant,
                selection,
                small,
                calm,
                gsap,
                token: (name) => landingStyle.getPropertyValue(`--lmap-${name}`).trim(),
              }),
            )
            .then((api) => {
              if (alive) mapApi = api;
              else api.remove();
            })
            .catch(() => flag('no-map'));
        },
        { rootMargin: '700px' },
      );
    }
    disposers.push(() => mapApi?.remove());

    // 3D building state, driven by scroll
    const S = {
      rot: -0.75,
      glow: 0,
      focus: 0,
      zoom: 1.18,
      lift: 0,
      cost: 0,
      shift: small ? 0 : 1,
      build: 0,
      dive: 0,
      open: 0,
      explode: 0,
    };
    let building: { dispose: () => void } | null = null;
    if (calm || !webgl) flag('no-3d');
    else {
      let loaded = false;
      const canvas = byId<HTMLCanvasElement>('bld');
      const anchors = {
        t: [0, 1, 2].map((i) => byId(`aTag${i}`)),
        f: byId('aFocus'),
        c: byId('aCost'),
      };
      let panelHeight = 0;
      const bounds = new Map<HTMLElement, { width: number; height: number }>();
      const measure = () => {
        for (const el of [...anchors.t, anchors.f, anchors.c]) {
          if (el) bounds.set(el, { width: el.offsetWidth, height: el.offsetHeight });
        }
        panelHeight = Math.max(
          ...[...page.querySelectorAll<HTMLElement>('.how-txt')].map((el) => el.offsetHeight),
        );
      };
      const place = (el: HTMLElement | null, x: number, y: number, opacity: number) => {
        if (!el) return;
        let [a, b] = [x, y];
        if (small) {
          a = Math.max(10, Math.min(innerWidth - (bounds.get(el)?.width ?? 0) - 10, x));
          b = Math.max(
            104,
            Math.min(innerHeight - panelHeight - 24 - (bounds.get(el)?.height ?? 0), y),
          );
        }
        const alpha = opacity.toFixed(2);
        if (el.style.opacity !== alpha) el.style.opacity = alpha;
        if (opacity > 0.001) {
          const transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`;
          if (el.style.transform !== transform) el.style.transform = transform;
        }
      };
      const load3d = () => {
        if (loaded || !canvas || !alive) return;
        loaded = true;
        if (small) {
          measure();
          void document.fonts.ready.then(measure);
          on(window, 'resize', measure);
        }
        const options = {
          mobile: small,
          onFrame(p: Frame) {
            p.vacant
              .slice(0, 3)
              .forEach((q, k) =>
                place(
                  anchors.t[k] ?? null,
                  q.x + 10,
                  q.y - 34,
                  S.glow * (1 - S.dive) * (1 - S.cost),
                ),
              );
            place(anchors.f, p.room.x - 90, p.room.y - (small ? 150 : 190), S.focus);
            place(anchors.c, p.cost.x + (small ? -96 : 28), p.cost.y - 30, S.cost);
          },
        };
        import('./building3d')
          .then(({ mountBuilding }) => {
            if (alive) building = mountBuilding(canvas, S, options);
          })
          .catch(() => flag('no-3d'));
      };
      observe(byId('how'), ([entry]) => entry?.isIntersecting && load3d(), { rootMargin: '900px' });
    }
    disposers.push(() => building?.dispose());

    const disposePage = () => {
      alive = false;
      for (const dispose of disposers.reverse()) dispose();
      root.classList.remove(...added, 'pl-on');
    };
    if (calm) return disposePage;

    // Motion: GSAP, Lenis and the scroll chapters, after first paint
    void import('./landing-scroll').then(({ runLandingScroll }) => {
      if (!alive) return;
      gsapRef = runLandingScroll({
        page,
        locale,
        small,
        touch,
        ready,
        S,
        disposers,
        isAlive: () => alive,
        byId,
        on,
        flag,
      });
    });

    return disposePage;
  }, [locale, text, vacant]);

  return null;
}
