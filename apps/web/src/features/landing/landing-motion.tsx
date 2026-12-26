'use client';

import { useEffect } from 'react';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import 'maplibre-gl/dist/maplibre-gl.css';
import { hasGraphicsCard } from './graphics';
import { byDistance, listed, type AreaRow, type Zone } from './landing-areas';
import type { Campus, LandingMap, MapText, Selection } from './landing-map';
import { streetPhoto, unsplash } from './landing-media';
import { createPace } from './pace';

interface LandingMotionProps {
  locale: Locale;
  text: MapText;
  /** Every area, nearest to the first campus first. */
  rows: AreaRow[];
  zones: Zone[];
  campuses: Campus[];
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

/** The visitor is at home on the page: the first scroll or, on a computer, a few quiet seconds. */
const settled = (waitForScroll: boolean) =>
  new Promise<void>((resolve) => {
    if (scrollY > 0) return resolve();
    addEventListener('scroll', () => resolve(), { once: true, passive: true });
    if (!waitForScroll) setTimeout(resolve, 3500);
  });

/**
 * Everything the prototype's scripts did (shared.js, loading.js and the page script of v4-blend.html), in one
 * effect: the search tabs, FAQ, campus controls, the map, the 3D
 * building and the scroll story. GSAP, Lenis, MapLibre and three load after first paint. Reduced motion and
 * Save-Data get every section at rest, with no video, WebGL or smooth scroll. All of it is undone on unmount,
 * so the rest of the app never inherits the landing's classes, listeners or scroll triggers.
 */
export function LandingMotion({ locale, text, rows, zones, campuses }: LandingMotionProps) {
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

    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(hover: none)').matches;
    const calm = reduce || !!connection?.saveData;
    const small = innerWidth < 860;
    const webgl = 'WebGLRenderingContext' in window;
    // Set-up starts ahead of the visitor on a good connection, and close to its section on a slow one.
    const quick = (connection?.effectiveType ?? '4g') === '4g';
    const pace = createPace();
    disposers.push(pace.stop);
    /** Watches how far away a section is, in pixels, without reading the layout. */
    const within = (el: Element | null, distance: number) => {
      let close = false;
      const arrived = new Promise<void>((resolve) =>
        observe(
          el,
          ([entry]) => {
            close = !!entry?.isIntersecting;
            if (close) resolve();
          },
          { rootMargin: `${distance}px 0px` },
        ),
      );
      return { isClose: () => close, arrived };
    };
    if (calm) flag('no-motion');
    if (touch) flag('touch');

    // The document script arms the preloader on the first landing visit in a session.
    let release: () => void = () => undefined;
    const ready = new Promise<void>((resolve) => (release = resolve));
    const roofs = page.querySelector<HTMLImageElement>('.hero-roofs');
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
        // Decoded, so the rooftops never pop in over the motto
        roofs?.decode().catch(() => undefined) ?? Promise.resolve(),
      ];
      let done = 0;
      tasks.forEach((task) =>
        task.then(() => bar?.style.setProperty('--p', (++done / tasks.length).toFixed(3))),
      );
      void Promise.all(tasks).then(finish);
      const cap = setTimeout(finish, 1600);
      disposers.push(() => clearTimeout(cap));
    } else release();

    /** The photo that stands in when the 3D street cannot run. */
    const no3d = () => {
      const photo = byId<HTMLImageElement>('howImg');
      if (photo) photo.src = unsplash(streetPhoto, 1000);
      flag('no-3d');
    };

    // The closing poster plays once, when a good part of its prints is on screen
    const advert = byId('advert');
    if (!calm) flag('advert-set');
    observe(
      advert?.firstElementChild ?? null,
      ([entry]) => entry?.isIntersecting && advert?.classList.add('live'),
      { threshold: 0.35 },
    );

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
    const watchTints = () =>
      page.querySelectorAll('main > [data-tint]').forEach((el) => tintObserver.observe(el));
    watchTints();
    // Some sections are streamed in after this has run
    const streamed = new MutationObserver(watchTints);
    streamed.observe(page.querySelector('main')!, { childList: true });
    disposers.push(() => {
      streamed.disconnect();
      tintObserver.disconnect();
    });

    // Skeletons: media boxes shimmer until their image arrives
    const skeleton = () =>
      page.querySelectorAll('img').forEach((img) => {
        if (
          img.closest(
            '.preloader, .tints, .hero, nav, footer, .maplibregl-map, .card, #app, .advert',
          )
        )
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
    const areaCount = small ? listed.small : listed.wide;
    const selection: Selection = {
      campus: campuses[0]!,
      area: rows[0]!,
      listed: rows.slice(0, areaCount),
    };
    let mapApi: LandingMap | null = null;
    /** Lists the areas nearest to the chosen campus, and chooses the first. */
    const listAreas = () => {
      const order = byDistance(rows, selection.campus.id);
      selection.listed = order.slice(0, areaCount);
      selection.area = order[0]!;
      const list = byId('areaList');
      order.forEach((row, i) => {
        const button = list?.querySelector<HTMLElement>(`[data-area="${row.id}"]`);
        if (!list || !button) return;
        const time = row.minutes[selection.campus.id];
        button.querySelector('[data-min]')!.textContent = time
          ? fill(text.minutes, { n: number(time) })
          : '';
        button.hidden = i >= areaCount;
        button.classList.toggle('on', i === 0);
        button.setAttribute('aria-pressed', String(i === 0));
        list.append(button);
      });
    };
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
      selection.campus = campuses[Number(button.dataset.c)] ?? selection.campus;
      listAreas();
    });
    choose(byId('areaList'), '.hl-row', (button) => {
      selection.area = rows.find(({ id }) => id === button.dataset.area) ?? selection.area;
    });

    // Map: set up after the 3D street, before the reader arrives; never on Save-Data or without WebGL
    const mapCard = byId('mapCard');
    const mapEl = byId('map');
    const loadMap = async () => {
      if (!mapEl || !mapCard) return;
      const { isClose } = within(mapCard, 700);
      await pace.turn(isClose);
      const [{ mountLandingMap }, { gsap }] = await Promise.all([
        import('./landing-map'),
        import('gsap'),
        import('maplibre-gl'),
      ]);
      await pace.turn(isClose);
      const landingStyle = getComputedStyle(page);
      const api = await mountLandingMap({
        container: mapEl,
        stage: mapCard,
        locale,
        text,
        rows,
        zones,
        campuses,
        selection,
        small,
        gsap,
        turn: () => pace.turn(isClose),
        token: (name) => landingStyle.getPropertyValue(`--lmap-${name}`).trim(),
      });
      if (alive) mapApi = api;
      else api.remove();
    };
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
    const load3d = async () => {
      const canvas = byId<HTMLCanvasElement>('bld');
      const anchors = {
        t: [0, 1, 2].map((i) => byId(`aTag${i}`)),
        f: byId('aFocus'),
        c: byId('aCost'),
      };
      let panelHeight = 0;
      let costLimit = Infinity;
      const bounds = new Map<HTMLElement, { width: number; height: number }>();
      const measure = () => {
        for (const el of [...anchors.t, anchors.f, anchors.c]) {
          if (el) bounds.set(el, { width: el.offsetWidth, height: el.offsetHeight });
        }
        panelHeight = Math.max(
          ...[...page.querySelectorAll<HTMLElement>('.how-txt')].map((el) => el.offsetHeight),
        );
        // On a wide screen the cost stays clear of the caption beside it.
        const beside = page.querySelector('.how-step:last-child .how-txt');
        if (beside && !small)
          costLimit =
            beside.getBoundingClientRect().left -
            (bounds.get(anchors.c as HTMLElement)?.width ?? 0) -
            32;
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
      if (!canvas) return;
      measure();
      void document.fonts.ready.then(measure);
      on(window, 'resize', measure);
      const { isClose } = within(byId('how'), 600);
      const options = {
        mobile: small,
        turn: () => pace.turn(isClose),
        onFrame(p: Frame) {
          p.vacant
            .slice(0, 3)
            .forEach((q, k) =>
              place(
                anchors.t[k] ?? null,
                q.x + 10,
                q.y - 34,
                S.glow * Math.max(0, 1 - S.dive * 5) * (1 - S.cost),
              ),
            );
          place(anchors.f, p.room.x - 90, p.room.y - (small ? 150 : 190), S.focus);
          place(
            anchors.c,
            Math.min(costLimit, p.cost.x + (small ? -96 : 28)),
            p.cost.y - 30,
            S.cost,
          );
        },
      };
      await pace.turn(isClose);
      if (!hasGraphicsCard()) throw new Error('No graphics card to draw the street with.');
      const { mountBuilding } = await import('./building3d');
      await pace.turn(isClose);
      const street = mountBuilding(canvas, S, options);
      building = street;
      await street.ready;
    };
    disposers.push(() => building?.dispose());

    if (calm || !webgl) {
      no3d();
      flag('no-map');
    } else {
      // Ahead of time once the visitor sets off, or as they arrive when the connection is slow.
      const far = quick ? 14000 : 900;
      const street = within(byId('how'), far)
        .arrived.then(() => (quick ? settled(small) : undefined))
        .then(load3d)
        .catch(() => alive && no3d());
      void Promise.all([street, within(mapCard, far).arrived])
        .then(loadMap)
        .catch(() => flag('no-map'));
    }

    const disposePage = () => {
      alive = false;
      for (const dispose of disposers.reverse()) dispose();
      root.classList.remove(...added, 'pl-on');
    };
    if (calm) return disposePage;

    // Motion: GSAP, Lenis and the scroll chapters, after first paint
    void import('./landing-scroll').then(({ runLandingScroll }) => {
      if (!alive) return;
      runLandingScroll({
        page,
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
  }, [locale, text, rows, zones, campuses]);

  return null;
}
