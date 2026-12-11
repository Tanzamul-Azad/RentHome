import type { gsap as GsapType } from 'gsap';
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
} from 'maplibre-gl';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { areaPlaces, campusPlaces, commuteMinutes } from './landing-media';

export interface MapText {
  areaNames: string[];
  campusNames: string[];
  free: string;
  soon: string;
  minutes: string;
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
  vacant: number[];
  selection: { campus: number; area: number };
  small: boolean;
  calm: boolean;
  gsap: typeof GsapType;
  /** Reads a landing palette token (CSS custom property on .landing). */
  token: (name: string) => string;
}

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const capIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>';

const metresToLng = (metres: number, lat: number) =>
  metres / (111320 * Math.cos((lat * Math.PI) / 180));
const metresToLat = (metres: number) => metres / 110540;

function circle([lng, lat]: [number, number], radius: number, steps = 64): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [lng + metresToLng(radius, lat) * Math.cos(a), lat + metresToLat(radius) * Math.sin(a)];
  });
}

/** Sample dots, placed at random inside each area with free places. Never real addresses. */
function sampleDots(vacant: number[]) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return areaPlaces.flatMap(({ center, radius }, i) =>
    Array.from({ length: vacant[i] ?? 0 }, () => {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * radius * 0.85;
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

/** The areas map: MapLibre with OpenFreeMap tiles (OpenStreetMap data), recoloured to the landing palette. */
export async function mountLandingMap(o: MountOptions): Promise<LandingMap> {
  const { default: maplibregl } = await import('maplibre-gl');
  const { gsap, token, small, calm } = o;
  const minutes = (n: number) => fill(o.text.minutes, { n: formatNumber(n, o.locale) });

  const map: MapLibreMap = new maplibregl.Map({
    container: o.container,
    style: STYLE_URL,
    center: [90.428, 23.772],
    zoom: 12.2,
    cooperativeGestures: true,
    attributionControl: { compact: true },
    maxZoom: 17.5,
    minZoom: 11,
    maxPitch: 70,
    pixelRatio: Math.min(devicePixelRatio, small ? 1.5 : 2),
    fadeDuration: 200,
  });
  map.addControl(
    new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }),
    'top-right',
  );

  let api: LandingMap = { update: () => undefined, remove: () => map.remove() };
  let viewObserver: IntersectionObserver | null = null;

  map.on('load', () => {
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
        features: areaPlaces.map((place, i) => ({
          type: 'Feature',
          properties: { live: (o.vacant[i] ?? 0) > 0 },
          geometry: { type: 'Polygon', coordinates: [circle(place.center, place.radius)] },
        })),
      },
    });
    const isLive: ExpressionSpecification = ['get', 'live'];
    map.addLayer(
      {
        id: 'zone-fill',
        type: 'fill',
        source: 'zones',
        paint: {
          'fill-color': ['case', isLive, live, ink],
          'fill-opacity': ['case', isLive, 0.1, 0.05],
        },
      },
      'b3d',
    );
    map.addLayer({
      id: 'zone-line',
      type: 'line',
      source: 'zones',
      paint: {
        'line-color': ['case', isLive, live, ink],
        'line-opacity': ['case', isLive, 0.7, 0.35],
        'line-width': 1.5,
        'line-dasharray': [2, 2],
      },
    });
    map.addSource('dots', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: sampleDots(o.vacant) },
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

    const marker = (el: HTMLElement, at: [number, number]): Marker =>
      new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 5] })
        .setLngLat(at)
        .addTo(map);
    const areaMarkers = areaPlaces.map((place, i) => {
      const count = o.vacant[i] ?? 0;
      const name = o.text.areaNames[i] ?? '';
      return count > 0
        ? marker(
            pin('live', name, fill(o.text.free, { n: formatNumber(count, o.locale) })),
            place.center,
          )
        : marker(pin('', name, o.text.soon), place.center);
    });
    const campusMarkers = campusPlaces.map((at, i) =>
      marker(pin('uni', o.text.campusNames[i] ?? '', undefined, capIcon), at),
    );
    const minutesEl = document.createElement('div');
    minutesEl.className = 'mk-min';
    const minutesMarker = new maplibregl.Marker({ element: minutesEl })
      .setLngLat(areaPlaces[0]!.center)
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
      const pins = [...areaMarkers, ...campusMarkers].map((m) => m.getElement());
      if (calm) {
        for (const el of pins) el.style.opacity = '1';
        minutesEl.style.opacity = '1';
        map.setPaintProperty('dots', 'circle-radius', dotRadius(1));
        return;
      }
      pins.forEach((el, i) => {
        gsap.set(el, { opacity: 1 });
        gsap
          .timeline({ delay: i * 0.09 })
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
      const grow = { r: 0 };
      gsap.to(grow, {
        r: 1,
        duration: 0.8,
        delay: 0.3,
        ease: 'expo.out',
        onUpdate: () => map.setPaintProperty('dots', 'circle-radius', dotRadius(grow.r)),
      });
    };

    api = {
      update(fly) {
        const area = areaPlaces[o.selection.area]!.center;
        const campus = campusPlaces[o.selection.campus]!;
        campusMarkers.forEach((m, k) =>
          m.getElement().classList.toggle('on', k === o.selection.campus),
        );
        areaMarkers.forEach((m, k) =>
          m.getElement().classList.toggle('dim', k !== o.selection.area),
        );
        const route = map.getSource('route');
        if (route?.type === 'geojson')
          (route as GeoJSONSource).setData({
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: [campus, area] },
          });
        minutesMarker.setLngLat([(campus[0] + area[0]) / 2, (campus[1] + area[1]) / 2]);
        minutesEl.textContent = minutes(commuteMinutes[o.selection.campus]![o.selection.area]!);
        if (!fly) return;
        const camera = map.cameraForBounds(
          new maplibregl.LngLatBounds(campus, campus).extend(area),
          {
            padding: small
              ? { top: 70, bottom: 150, left: 40, right: 40 }
              : { top: 120, bottom: 90, left: 90, right: 90 },
          },
        );
        if (!camera?.center) return;
        const view = {
          center: camera.center,
          zoom: Math.min(camera.zoom ?? 14, 15.6),
          pitch: 60,
          bearing: -24,
        };
        if (calm) map.jumpTo(view);
        else map.flyTo({ ...view, duration: 1600, essential: false });
      },
      remove() {
        viewObserver?.disconnect();
        map.remove();
      },
    };
    api.update(false);

    // The one cinematic move: from a flat city view down into the area, once, when the map is in view.
    viewObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        viewObserver?.disconnect();
        const view = {
          center: (small ? [90.4236, 23.7664] : [90.4285, 23.7655]) as [number, number],
          zoom: small ? 14 : 14.5,
          pitch: 60,
          bearing: -24,
          ...(small ? { offset: [0, -50] as [number, number] } : {}),
        };
        if (calm) {
          map.jumpTo(view);
          popPins();
        } else {
          map.flyTo({ ...view, duration: 2400, curve: 1.2, essential: false });
          map.once('moveend', popPins);
        }
      },
      { threshold: 0.45 },
    );
    viewObserver.observe(o.stage);
  });

  return {
    update: (fly) => api.update(fly),
    remove: () => api.remove(),
  };
}
