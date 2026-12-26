import type { gsap as GsapType } from 'gsap';
import type * as MapLibre from 'maplibre-gl';
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { AreaRow, CampusId, Zone } from './landing-areas';

export interface MapText {
  free: string;
  minutes: string;
}

export interface Campus {
  id: CampusId;
  short: string;
  at: [number, number];
}

/** What the reader has chosen, and the areas listed beside the map. */
export interface Selection {
  campus: Campus;
  area: AreaRow;
  listed: AreaRow[];
}

export interface LandingMap {
  /** Redraw the campus-to-area route; `fly` also moves the camera to frame it. */
  update(fly: boolean): void;
  remove(): void;
}

interface MountOptions {
  container: HTMLElement;
  /** The element whose arrival in view starts the one cinematic camera move. */
  stage: HTMLElement;
  locale: Locale;
  text: MapText;
  rows: AreaRow[];
  zones: Zone[];
  campuses: Campus[];
  selection: Selection;
  small: boolean;
  gsap: typeof GsapType;
  /** Waits for a good moment for the next piece of set-up (see pace.ts). */
  turn: () => Promise<void>;
  /** Reads a landing palette token (CSS custom property on .landing). */
  token: (name: string) => string;
}

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const capIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>';

const metresToLng = (metres: number, lat: number) =>
  metres / (111320 * Math.cos((lat * Math.PI) / 180));
const metresToLat = (metres: number) => metres / 110540;

function circle([lng, lat]: Zone['center'], radius: number, steps = 64): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [lng + metresToLng(radius, lat) * Math.cos(a), lat + metresToLat(radius) * Math.sin(a)];
  });
}

/** A block's circle on the map, in metres. */
const ZONE = 420;

/** Sample dots, placed at random inside each block with free places. Never real addresses. */
function sampleDots(zones: Zone[]) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return zones.flatMap(({ center, count }) =>
    Array.from({ length: count }, () => {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * ZONE * 0.85;
      return {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'Point' as const,
          coordinates: [
            center[0] + metresToLng(d, center[1]) * Math.cos(a),
            center[1] + metresToLat(d) * Math.sin(a),
          ],
        },
      };
    }),
  );
}

function pin(kind: string, label: string, note?: string, icon?: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = `mk ${kind}`;
  const card = document.createElement('div');
  card.className = 'card';
  if (icon) card.innerHTML = icon;
  if (kind === 'live')
    card.append(Object.assign(document.createElement('i'), { className: 'live' }));
  card.append(label);
  if (note) card.append(Object.assign(document.createElement('small'), { textContent: note }));
  el.append(
    card,
    Object.assign(document.createElement('i'), { className: 'stem' }),
    Object.assign(document.createElement('i'), { className: 'base' }),
  );
  return el;
}

/** The way the framed view is turned, in degrees. */
const BEARING = -24;

/** How long set-up waits for the map's pictures before it goes on without them, in ms. */
const PATIENCE = 15000;

const veils = {
  background: ['background-opacity'],
  fill: ['fill-opacity'],
  line: ['line-opacity'],
  symbol: ['icon-opacity', 'text-opacity'],
  circle: ['circle-opacity', 'circle-stroke-opacity'],
  'fill-extrusion': ['fill-extrusion-opacity'],
} as const;

/**
 * Draws the map only when `turn` allows it, and starts with every layer hidden. The first drawing
 * of a layer compiles its shader and stops the page for a moment, so layers appear one at a time.
 */
function drawInTurns(map: MapLibreMap, turn: () => Promise<void>) {
  const draw = map.triggerRepaint;
  map.triggerRepaint = () => undefined;
  const opacities = new Map<string, [property: string, value: unknown][]>();
  const settle = async () => {
    const limit = performance.now() + PATIENCE;
    do {
      await turn();
      map.redraw();
    } while (!map.loaded() && performance.now() < limit);
  };
  return {
    /** Waits until everything in view has arrived. */
    settle,
    hide: () => {
      for (const { id, type } of map.getStyle().layers) {
        if (opacities.has(id)) continue;
        const properties = veils[type as keyof typeof veils] ?? [];
        opacities.set(
          id,
          properties.map((property) => [property, map.getPaintProperty(id, property)]),
        );
        for (const property of properties) {
          // Without this the layer would fade out, and be drawn all the way.
          map.setPaintProperty(id, `${property}-transition`, { duration: 0 });
          map.setPaintProperty(id, property, 0);
        }
      }
    },
    show: async () => {
      for (const [id, values] of opacities) {
        await turn();
        for (const [property, value] of values) map.setPaintProperty(id, property, value);
        map.redraw();
      }
    },
    /** Hands drawing back to the map. */
    release: () => {
      map.triggerRepaint = draw;
      map.triggerRepaint();
    },
  };
}

/** The areas map: MapLibre with OpenFreeMap tiles (OpenStreetMap data), recoloured to the landing palette. */
export async function mountLandingMap(o: MountOptions): Promise<LandingMap> {
  const { default: maplibregl } = await import('maplibre-gl');
  const { small } = o;
  const start = {
    center: [90.402, 23.785] as [number, number],
    zoom: small ? 10.4 : 11,
    pitch: 0,
    bearing: 0,
  };
  const map: MapLibreMap = new maplibregl.Map({
    container: o.container,
    style: STYLE_URL,
    ...start,
    cooperativeGestures: true,
    attributionControl: { compact: true },
    maxZoom: 17.5,
    minZoom: 10,
    maxPitch: 70,
    pixelRatio: Math.min(devicePixelRatio, small ? 1.5 : 2),
    fadeDuration: 200,
  });
  map.addControl(
    new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }),
    'top-right',
  );

  try {
    return await dress(map, maplibregl, start, o);
  } catch (error) {
    map.remove();
    throw error;
  }
}

/** Recolours the map, adds the areas, campuses and buildings, and readies the camera's one flight. */
async function dress(
  map: MapLibreMap,
  { Marker, LngLatBounds }: Pick<typeof MapLibre, 'Marker' | 'LngLatBounds'>,
  start: { center: [number, number]; zoom: number; pitch: number; bearing: number },
  o: MountOptions,
): Promise<LandingMap> {
  const { gsap, token, small } = o;
  /** The dots' size while they grow in. */
  const grow = { r: 0 };
  const minutes = (n: number) => fill(o.text.minutes, { n: formatNumber(n, o.locale) });
  const drawing = drawInTurns(map, o.turn);
  map.once('style.load', drawing.hide);
  await drawing.settle();
  if (!map.isStyleLoaded()) throw new Error('The map did not arrive.');
  if (small) {
    const credits = o.container.querySelector('.maplibregl-ctrl-attrib');
    credits?.classList.remove('maplibregl-compact-show');
    credits?.removeAttribute('open');
  }
  const paint = (id: string, property: string, value: string) => {
    if (map.getLayer(id)) map.setPaintProperty(id, property, value);
  };
  paint('background', 'background-color', token('ground'));
  paint('landuse_residential', 'fill-color', token('residential'));
  paint('park', 'fill-color', token('park'));
  paint('landcover_wood', 'fill-color', token('wood'));
  paint('water', 'fill-color', token('water'));
  paint('waterway', 'line-color', token('waterway'));
  for (const id of ['highway_minor', 'highway_major_inner', 'highway_motorway_inner'])
    paint(id, 'line-color', token('road'));
  map.setSky({
    'sky-color': token('sky'),
    'horizon-color': token('horizon'),
    'fog-color': token('horizon'),
    'sky-horizon-blend': 0.7,
    'horizon-fog-blend': 0.8,
    'fog-ground-blend': 0.35,
  });
  map.setLight({
    anchor: 'map',
    position: [1.3, 205, 35],
    color: token('light'),
    intensity: 0.42,
  });

  const live = token('live');
  const ink = token('ink');
  const firstSymbol = map.getStyle().layers.find((layer) => layer.type === 'symbol')?.id;
  const height: ExpressionSpecification = ['coalesce', ['get', 'render_height'], 12];
  map.addLayer(
    {
      id: 'b3d',
      type: 'fill-extrusion',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 13.5,
      paint: {
        'fill-extrusion-color': [
          'interpolate',
          ['linear'],
          height,
          0,
          token('b0'),
          30,
          token('b30'),
          80,
          token('b80'),
        ],
        'fill-extrusion-height': height,
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.92,
        'fill-extrusion-vertical-gradient': true,
      },
    },
    firstSymbol,
  );
  map.addSource('zones', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: o.zones.map(({ center }) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [circle(center, ZONE)] },
      })),
    },
  });
  map.addLayer(
    {
      id: 'zone-fill',
      type: 'fill',
      source: 'zones',
      paint: {
        'fill-color': live,
        'fill-opacity': 0.1,
      },
    },
    'b3d',
  );
  map.addLayer({
    id: 'zone-line',
    type: 'line',
    source: 'zones',
    paint: {
      'line-color': live,
      'line-opacity': 0.7,
      'line-width': 1.5,
      'line-dasharray': [2, 2],
    },
  });
  map.addSource('dots', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: sampleDots(o.zones) },
  });
  map.addLayer({
    id: 'dots',
    type: 'circle',
    source: 'dots',
    paint: {
      'circle-radius': 0,
      'circle-color': live,
      'circle-stroke-color': token('white'),
      'circle-stroke-width': 2,
      'circle-pitch-alignment': 'map',
    },
  });
  map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    layout: { 'line-cap': 'round' },
    paint: { 'line-color': ink, 'line-width': 2.5, 'line-dasharray': [0.1, 2.2] },
  });

  const marker = (el: HTMLElement, at: [number, number]): MapLibre.Marker =>
    new Marker({ element: el, anchor: 'bottom', offset: [0, 5] }).setLngLat(at).addTo(map);
  const areaMarkers = o.rows
    .filter((row) => row.vacant > 0)
    .map((row) => {
      const note = fill(o.text.free, { n: formatNumber(row.vacant, o.locale) });
      return { row, pin: marker(pin('live', row.name, note), row.center) };
    });
  const campusMarkers = o.campuses.map((campus) => ({
    campus,
    pin: marker(pin('uni', campus.short, undefined, capIcon), campus.at),
  }));
  const minutesEl = document.createElement('div');
  minutesEl.className = 'mk-min';
  const minutesMarker = new Marker({ element: minutesEl })
    .setLngLat(o.selection.area.center)
    .addTo(map);

  const dotRadius = (k: number): ExpressionSpecification => [
    'interpolate',
    ['linear'],
    ['zoom'],
    12,
    3 * k,
    16,
    7 * k,
  ];
  const popPins = () => {
    const pins = [...areaMarkers, ...campusMarkers].map((m) => m.pin.getElement());
    pins.forEach((el, i) => {
      gsap.set(el, { opacity: 1 });
      gsap
        .timeline({ delay: Math.min(i, 6) * 0.09 })
        .from(el.querySelector('.base'), { scale: 0, duration: 0.4, ease: 'expo.out' })
        .from(el.querySelector('.stem'), { scaleY: 0, duration: 0.45, ease: 'expo.out' }, 0.08)
        .from(
          el.querySelector('.card'),
          {
            y: 14,
            scale: 0.7,
            opacity: 0,
            transformOrigin: '50% 100%',
            duration: 0.6,
            ease: 'expo.out',
          },
          0.18,
        );
    });
    gsap.to(minutesEl, { opacity: 1, duration: 0.4, delay: 0.7 });
    gsap.to(grow, {
      r: 1,
      duration: 0.8,
      delay: 0.3,
      ease: 'expo.out',
      onUpdate: () => map.setPaintProperty('dots', 'circle-radius', dotRadius(grow.r)),
    });
  };

  /** The view that frames the chosen campus and area. */
  const frame = () => {
    const { campus, area } = o.selection;
    const camera = map.cameraForBounds(new LngLatBounds(campus.at, campus.at).extend(area.center), {
      // A pin's card is wide, and on a phone the legend and the area cards lie over the map.
      bearing: BEARING,
      padding: small
        ? { top: 120, bottom: 150, left: 72, right: 72 }
        : { top: 120, bottom: 110, left: 130, right: 130 },
    });
    return {
      center: camera?.center ?? area.center,
      zoom: Math.min(camera?.zoom ?? 14, small ? 14.4 : 15),
      pitch: 60,
      bearing: BEARING,
    };
  };

  const api: LandingMap = {
    update(fly) {
      const { campus, area, listed } = o.selection;
      campusMarkers.forEach((m) =>
        m.pin.getElement().classList.toggle('on', m.campus.id === campus.id),
      );
      areaMarkers.forEach((m) => {
        const el = m.pin.getElement();
        el.hidden = !listed.includes(m.row);
        el.classList.toggle('dim', m.row.id !== area.id);
      });
      const route = map.getSource('route');
      if (route?.type === 'geojson')
        (route as GeoJSONSource).setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [campus.at, area.center] },
        });
      minutesMarker.setLngLat([
        (campus.at[0] + area.center[0]) / 2,
        (campus.at[1] + area.center[1]) / 2,
      ]);
      const time = area.minutes[campus.id];
      minutesEl.hidden = !time;
      minutesEl.textContent = time ? minutes(time) : '';
      if (fly) map.flyTo({ ...frame(), duration: 1600, essential: false });
    },
    remove() {
      viewObserver.disconnect();
      gsap.killTweensOf(grow);
      map.remove();
    },
  };
  api.update(false);

  // The one cinematic move: from a flat city view down into the area, once, when the map is in view.
  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      viewObserver.disconnect();
      map.flyTo({ ...frame(), duration: 2400, curve: 1.2, essential: false });
      map.once('moveend', popPins);
    },
    { threshold: 0.45 },
  );
  // Visit the landing spot out of sight first: its tiles and shaders are then ready for the flight.
  drawing.hide();
  map.jumpTo(frame());
  await drawing.settle();
  await drawing.show();
  map.jumpTo(start);
  await drawing.settle();
  drawing.release();
  viewObserver.observe(o.stage);
  return api;
}
