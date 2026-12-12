'use client';

import type { gsap as GsapType } from 'gsap';
import { useEffect } from 'react';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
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
    const clockFormat = new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const tick = () => {
      if (clock) clock.textContent = clockFormat.format(new Date());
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
        if (img.closest('.preloader, .tints, .hero, nav, footer, .maplibregl-map, #deckEl')) return;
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

    // FAQ topic filter (the open/close motion is added once GSAP is in)
    const faqTopics = byId('faqTopics');
    const faqItems = [...page.querySelectorAll<HTMLDetailsElement>('#faqList details')];
    choose(faqTopics, 'button', (button) => {
      const topic = button.dataset.t;
      faqItems.forEach((item) => (item.hidden = topic !== 'all' && item.dataset.topic !== topic));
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

    // Motion: GSAP (ScrollTrigger, SplitText) and Lenis, after first paint
    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('gsap/SplitText'),
      import('lenis'),
    ]).then(([{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }]) => {
      if (!alive) return;
      gsapRef = gsap;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      const ctx = gsap.context(() => undefined, page);
      disposers.push(() => ctx.revert());

      // FAQ: one smooth open and close (320 ms, height only)
      faqItems.forEach((item) => {
        const summary = item.querySelector('summary');
        const answer = item.querySelector<HTMLElement>('.ans');
        if (!summary || !answer) return;
        on(summary, 'click', (event) => {
          event.preventDefault();
          if (item.open)
            gsap.to(answer, {
              height: 0,
              duration: 0.32,
              ease: 'power2.inOut',
              onComplete: () => {
                item.open = false;
                answer.style.height = '';
              },
            });
          else {
            item.open = true;
            gsap.fromTo(
              answer,
              { height: 0 },
              {
                height: 'auto',
                duration: 0.32,
                ease: 'power2.out',
                onComplete: () => void (answer.style.height = ''),
              },
            );
          }
        });
      });
      on(faqTopics ?? page, 'click', () => ScrollTrigger.refresh());

      const lenis = new Lenis({ lerp: 0.135, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      const drive = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(drive);
      gsap.ticker.lagSmoothing(0);
      disposers.push(() => {
        gsap.ticker.remove(drive);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      });

      // Rotating word inside the To-Let tag; the tag's width follows the word
      const tag = page.querySelector<HTMLElement>('[data-rotate]');
      const word = tag?.querySelector<HTMLElement>('.word');
      if (tag && word) {
        const words = (tag.dataset.rotate ?? '').split('|');
        let i = 0;
        const measureWord = (value: string) => {
          const probe = word.cloneNode() as HTMLElement;
          probe.textContent = value;
          probe.style.cssText = 'position:absolute;visibility:hidden';
          tag.append(probe);
          const width = probe.getBoundingClientRect().width;
          probe.remove();
          return width;
        };
        const rotate = setInterval(() => {
          i = (i + 1) % words.length;
          const next = words[i] ?? '';
          gsap.to(word, {
            yPercent: -120,
            duration: 0.45,
            ease: 'power3.in',
            onComplete() {
              const extra = tag.getBoundingClientRect().width - word.getBoundingClientRect().width;
              word.textContent = next;
              gsap.to(tag, { width: measureWord(next) + extra, duration: 0.6, ease: 'expo.out' });
              gsap.fromTo(
                word,
                { yPercent: 120 },
                { yPercent: 0, duration: 0.7, ease: 'expo.out' },
              );
            },
          });
        }, 2600);
        disposers.push(() => clearInterval(rotate));
      }

      // Keep pointer work independent of layout reads.
      const grain = document.createElement('div');
      grain.className = 'grain';
      grain.setAttribute('aria-hidden', 'true');
      page.append(grain);
      disposers.push(() => grain.remove());
      if (!touch) {
        const cursor = page.querySelector<HTMLElement>('.cursor');
        const label = cursor?.querySelector('span');
        if (cursor && label) {
          flag('has-cursor');
          const qx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
          const qy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
          on(window, 'pointermove', (event) => {
            const e = event as PointerEvent;
            qx(e.clientX);
            qy(e.clientY);
            const target = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
            cursor.classList.toggle('big', !!target);
            if (target?.dataset.cursor) label.textContent = target.dataset.cursor;
          });
        }
      }

      void Promise.all([document.fonts.ready, ready]).then(() =>
        ctx.add(() => {
          if (!alive) return;

          // Text reveals: every [data-reveal] rises out of a mask
          page.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
            const type = el.dataset.reveal === 'words' ? 'words' : 'lines';
            SplitText.create(el, {
              type: type === 'words' ? 'words,lines' : 'lines',
              mask: type,
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self[type], {
                  yPercent: 115,
                  opacity: 0,
                  duration: 0.9,
                  ease: 'power4.out',
                  stagger: type === 'lines' ? 0.09 : 0.04,
                  scrollTrigger: { trigger: el, start: 'top 88%', once: true },
                }),
            });
          });
          gsap.set('[data-fade]', { opacity: 0 });
          ScrollTrigger.batch('[data-fade]', {
            start: 'top 90%',
            once: true,
            onEnter: (els) =>
              gsap.fromTo(
                els,
                { y: 16, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.8, ease: 'power4.out', stagger: 0.06 },
              ),
          });

          // Hero intro: the frame opens, the words rise (Bangla by word, never by letter), the tag arrives
          if (!small) {
            const lead = SplitText.create('.hero-h .t', {
              type: locale === 'bn' ? 'words' : 'chars,words',
              mask: 'words',
            });
            gsap
              .timeline({ defaults: { ease: 'expo.out' } })
              .from(
                '#stageIn',
                {
                  clipPath: 'inset(46% 26% 46% 26% round 28px)',
                  duration: 1.7,
                  ease: 'expo.inOut',
                },
                0,
              )
              .from('#heroVid', { scale: 1.15, duration: 2.4, ease: 'power3.out' }, 0)
              .from(
                locale === 'bn' ? lead.words : lead.chars,
                {
                  yPercent: 110,
                  duration: 1,
                  stagger: locale === 'bn' ? 0.08 : 0.02,
                  ease: 'power4.out',
                },
                0.8,
              )
              .from('.rot', { opacity: 0, y: 30, duration: 1.1 }, 1.15)
              .from(
                '.hero-in',
                { y: 12, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power4.out' },
                1.2,
              )
              .from('.dl-rule', { scaleX: 0, duration: 1.1, ease: 'expo.inOut' }, 1.3)
              .from('.nav .wrap', { opacity: 0, duration: 0.8 }, 0.9)
              .from('.hero .search', { y: 20, opacity: 0, duration: 0.9, ease: 'power4.out' }, 1.3);
          }
          gsap
            .timeline({
              scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5 },
            })
            .fromTo(
              '#stageIn',
              { clipPath: 'inset(0% 0% 0% 0% round 28px)' },
              { clipPath: 'inset(3% 2% 7% 2% round 34px)', ease: 'none' },
              0,
            )
            .to('#heroVid', { scale: 1.12, ease: 'none' }, 0)
            .to('.hero-copy', { yPercent: -18, opacity: 0, ease: 'none' }, 0);

          // Keep the deck slots stable across filters. Revert transforms and pinning
          // on a breakpoint change so the phone row remains natively scrollable.
          const deck = byId('deck');
          const rail = byId('deckEl');
          if (deck && rail) {
            const media = gsap.matchMedia();
            media.add(
              {
                desktop: '(min-width: 1100px) and (min-height: 760px)',
                compact: '(max-width: 1099.98px), (max-height: 759.98px)',
                reduced: '(prefers-reduced-motion: reduce)',
              },
              (context) => {
                const cards = Array.from(rail.children);
                if (context.conditions?.reduced || !cards.length) return;
                if (!context.conditions?.desktop) {
                  gsap.from(cards, {
                    x: 56,
                    opacity: 0,
                    duration: 0.8,
                    ease: 'power4.out',
                    stagger: 0.08,
                    scrollTrigger: { trigger: rail, start: 'top 90%', once: true },
                    clearProps: 'transform,opacity',
                  });
                  return;
                }
                deck.classList.add('deck-animated');
                rail.scrollLeft = 0;
                const mid = (cards.length - 1) / 2;
                const fan = gsap.timeline({
                  scrollTrigger: {
                    trigger: deck,
                    start: 'top top',
                    end: '+=130%',
                    pin: true,
                    scrub: 0.5,
                    invalidateOnRefresh: true,
                  },
                });
                cards.forEach((card, i) => {
                  if (i === 0) {
                    // The first cover arrives before pinning, so the section is never blank on entry.
                    gsap.fromTo(
                      card,
                      { y: 160, rotation: -10 },
                      {
                        y: 0,
                        rotation: -mid * 2.2,
                        ease: 'power2.out',
                        scrollTrigger: {
                          trigger: deck,
                          start: 'top 65%',
                          end: 'top top',
                          scrub: 0.3,
                        },
                      },
                    );
                    return;
                  }
                  fan.fromTo(
                    card,
                    {
                      y: () => innerHeight,
                      rotation: i % 2 ? 5 : -5,
                    },
                    {
                      y: -i * 6,
                      rotation: (i - mid) * 2.2,
                      duration: 1,
                      ease: 'power3.out',
                    },
                    (i - 1) * 0.36,
                  );
                });
                fan.to(
                  cards,
                  {
                    x: (i) => (i - mid) * Math.min(310, innerWidth / (cards.length + 0.65)),
                    y: (i) => Math.abs(i - mid) * 23,
                    rotation: (i) => (i - mid) * 5,
                    duration: 1.6,
                    ease: 'power2.inOut',
                  },
                  (cards.length - 1) * 0.36 + 0.3,
                );
                fan.to({}, { duration: 0.75 });
                // A keyboard visitor or a direct anchor should reach the open cards.
                const reveal = () => {
                  const trigger = fan.scrollTrigger;
                  if (trigger && fan.progress() < 0.83)
                    lenis.scrollTo(trigger.end - 1, { immediate: true });
                };
                const skip = page.querySelector('a[href="#deck"]');
                const jump = (event: Event) => {
                  event.preventDefault();
                  const trigger = fan.scrollTrigger;
                  if (trigger) lenis.scrollTo(trigger.end - 1);
                };
                const categories = deck.querySelector('.catalogue-types');
                categories?.addEventListener('click', reveal);
                rail.addEventListener('focusin', reveal);
                skip?.addEventListener('click', jump);
                return () => {
                  categories?.removeEventListener('click', reveal);
                  rail.removeEventListener('focusin', reveal);
                  skip?.removeEventListener('click', jump);
                  deck.classList.remove('deck-animated');
                };
              },
            );
            disposers.push(() => media.revert());
          }

          // Statement: words fill in as you read
          SplitText.create('#fill', {
            type: 'words',
            onSplit: (self) =>
              gsap.fromTo(
                self.words,
                { opacity: 0.14 },
                {
                  opacity: 1,
                  stagger: 0.1,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: '#fill',
                    start: 'top 78%',
                    end: 'bottom 42%',
                    scrub: true,
                  },
                },
              ),
          });
          gsap.utils.toArray<HTMLElement>('.inl').forEach((el) =>
            gsap.from(el, {
              scaleX: 0,
              transformOrigin: 'left',
              duration: 1,
              ease: 'expo.out',
              scrollTrigger: { trigger: el, start: 'top 75%', once: true },
            }),
          );

          // How, in beats: floors stack, free rooms light up, the camera enters one flat, then its full cost
          gsap.to(S, {
            build: 1,
            ease: 'none',
            scrollTrigger: { trigger: '#how', start: 'top 90%', end: 'top 5%', scrub: 0.34 },
          });
          flag('how-story');
          const how = gsap.timeline({
            defaults: { ease: 'power2.inOut' },
            scrollTrigger: { trigger: '#how', start: 'top top', end: 'bottom bottom', scrub: 0.45 },
          });
          const bars = page.querySelectorAll('.how-progress b');
          if (small) {
            how
              .to(S, { rot: -0.2, zoom: 1.04, duration: 24 }, 0)
              .to(S, { rot: 0.3, glow: 1, duration: 38 }, 18)
              .to(S, { rot: 0.5, dive: 1, duration: 32 }, 62)
              .to(S, { open: 1, focus: 1, duration: 26, ease: 'power3.out' }, 88)
              .to(S, { dive: 0, focus: 0, rot: 0.9, duration: 26 }, 122)
              .to(S, { explode: 1, zoom: 1.12, cost: 1, duration: 32 }, 134)
              .set({}, {}, 174);
            bars.forEach((bar, k) =>
              how.to(bar, { scaleX: 1, ease: 'none', duration: 43.5 }, k * 43.5),
            );
          } else {
            how
              .to(S, { rot: -0.2, zoom: 1.04, duration: 40 }, 0)
              .to(S, { rot: 0.3, glow: 1, shift: -1, duration: 45 }, 35)
              .to(S, { rot: 0.5, dive: 1, shift: 1, duration: 45 }, 105)
              .to(S, { open: 1, focus: 1, duration: 30, ease: 'power3.out' }, 140)
              .to(S, { dive: 0, focus: 0, rot: 0.9, shift: -1, duration: 40 }, 180)
              .to(S, { explode: 1, zoom: 1.12, cost: 1, duration: 35 }, 200)
              .set({}, {}, 240);
            bars.forEach((bar, k) =>
              how.to(bar, { scaleX: 1, ease: 'none', duration: 60 }, k * 60),
            );
          }
          // One caption at a time, on the same timeline as the camera. On phones
          // the view stays clear above the tabs, even when scrolling backwards.
          const captions = page.querySelectorAll<HTMLElement>('.how-txt');
          const cuts = small ? [0, 39, 84, 136] : [0, 56, 113, 199];
          captions.forEach((caption, i) => {
            const at = cuts[i] ?? 0;
            if (i)
              how.fromTo(
                caption,
                { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 7, ease: 'power2.out' },
                at,
              );
            const next = cuts[i + 1];
            if (next)
              how.to(caption, { opacity: 0, y: -9, duration: 6, ease: 'power1.in' }, next - 6);
          });
          // Window: push into the city, one window opens into a room
          const w = gsap.timeline({
            scrollTrigger: {
              trigger: '#winPin',
              start: 'top top',
              end: small ? '+=150%' : '+=260%',
              pin: true,
              scrub: 0.7,
              anticipatePin: 1,
            },
          });
          w.fromTo('#winCityW', { scale: 1 }, { scale: 2.6, ease: 'power2.in', duration: 3 }, 0)
            .to('#winT1', { opacity: 0, y: -40, duration: 0.8 }, 1.2)
            .to('#winGlow', { opacity: 0, duration: 0.4 }, 1.8)
            .to(
              '#winMask',
              { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power3.inOut', duration: 1.6 },
              1.6,
            )
            .to('#winRoom', { scale: 1, ease: 'power2.out', duration: 2.2 }, 1.6)
            .fromTo('#winT2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8 }, 2.9);
          ['.pin-a', '.pin-b', '.pin-c'].forEach((pin, i) => {
            const t = 3.4 + i * 0.45;
            w.to(pin, { opacity: 1, duration: 0.3 }, t)
              .from(`${pin} .pt`, { scale: 0, duration: 0.3 }, t)
              .from(`${pin} .ln2`, { scaleX: 0, duration: 0.4 }, t + 0.1)
              .from(`${pin} .ln2 + *`, { x: -16, opacity: 0, duration: 0.4 }, t + 0.3);
          });
          w.to({}, { duration: 0.8 });
          gsap.from('#winT1', {
            yPercent: 80,
            opacity: 0,
            duration: 1.2,
            ease: 'expo.out',
            scrollTrigger: { trigger: '#winPin', start: 'top 70%', once: true },
          });

          gsap.from('#sms .msg', {
            opacity: 0,
            y: 16,
            duration: 0.32,
            ease: 'power2.out',
            stagger: 0.5,
            scrollTrigger: { trigger: '#sms', start: 'top 70%', once: true },
          });

          ScrollTrigger.refresh();
        }),
      );
    });

    return disposePage;
  }, [locale, text, vacant]);

  return null;
}
