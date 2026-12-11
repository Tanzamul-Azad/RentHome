'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import maplibregl, { type ExpressionSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { cn } from '@renthome/ui/cn';
import type { MapBlock, MapText } from './map-types';
import styles from './results-map.module.css';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
/** Block circles are about 500 m across on the ground at every zoom (Dhaka's latitude). */
const BLOCK_RADIUS: ExpressionSpecification = [
  'interpolate',
  ['exponential', 2],
  ['zoom'],
  12,
  7.1,
  17,
  229,
];
/** Positron layers recoloured with the map tokens: layer, paint property, token (after `--color-map-`). */
const BASEMAP_PAINT: readonly [layer: string, property: string, token: string][] = [
  ['background', 'background-color', 'land'],
  ['landuse_residential', 'fill-color', 'residential'],
  ['park', 'fill-color', 'park'],
  ['landcover_wood', 'fill-color', 'wood'],
  ['water', 'fill-color', 'water'],
  ['waterway', 'line-color', 'waterway'],
  ['highway_minor', 'line-color', 'road'],
  ['highway_major_inner', 'line-color', 'road-major'],
  ['highway_motorway_inner', 'line-color', 'road-major'],
  ['building', 'fill-color', 'building'],
];
const LIST_SELECTOR = '[data-results] [data-block]';

function setLinked(blockId: string | null) {
  for (const card of document.querySelectorAll<HTMLElement>(LIST_SELECTOR)) {
    card.dataset.linked = String(card.dataset.block === blockId);
  }
}

interface ResultsMapProps {
  blocks: MapBlock[];
  text: MapText;
  /**
   * Called when a block is chosen, before its cards come into view. The full-screen map closes itself
   * here, and the list then jumps to the card instead of scrolling the whole way.
   */
  onSelect?: () => void;
  className?: string;
}

export default function ResultsMap({ blocks, text, onSelect, className }: ResultsMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [offline, setOffline] = useState(false);
  const select = useEffectEvent((blockId: string, reduceMotion: boolean) => {
    onSelect?.();
    setLinked(blockId);
    document.querySelector(`${LIST_SELECTOR}[data-block="${blockId}"]`)?.scrollIntoView({
      behavior: reduceMotion || onSelect ? 'auto' : 'smooth',
      block: 'center',
    });
  });

  useEffect(() => {
    if (!container.current || blocks.length === 0) return;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tokens = getComputedStyle(document.documentElement);
    const color = (name: string) => tokens.getPropertyValue(`--color-${name}`).trim();
    const navy = color('navy');
    const map = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      bounds: boundsOf(blocks),
      fitBoundsOptions: { padding: 64, maxZoom: 14.5 },
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: reduceMotion ? 0 : 300,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('error', () => {
      if (!navigator.onLine) setOffline(true);
    });

    const markers = new Map<string, HTMLButtonElement>();
    const highlight = (blockId: string | null) => {
      for (const [id, el] of markers) el.dataset.active = String(id === blockId);
      if (map.getLayer('blocks'))
        map.setFilter('blocks-active', ['==', ['get', 'id'], blockId ?? '']);
    };

    // Recolour as soon as the style is parsed, before tiles draw, so the grey base never shows.
    map.once('style.load', () => {
      for (const [layer, property, token] of BASEMAP_PAINT) {
        if (map.getLayer(layer)) map.setPaintProperty(layer, property, color(`map-${token}`));
      }
    });

    map.on('load', () => {
      map.addSource('blocks', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: blocks.map((b) => ({
            type: 'Feature',
            properties: { id: b.id },
            geometry: { type: 'Point', coordinates: [b.center[0], b.center[1]] },
          })),
        },
      });
      const circle = {
        'circle-radius': BLOCK_RADIUS,
        'circle-pitch-alignment': 'map' as const,
        'circle-color': navy,
        'circle-stroke-color': navy,
      };
      map.addLayer({
        id: 'blocks',
        type: 'circle',
        source: 'blocks',
        paint: {
          ...circle,
          'circle-opacity': 0.16,
          'circle-stroke-width': 1,
          'circle-stroke-opacity': 0.6,
        },
      });
      map.addLayer({
        id: 'blocks-active',
        type: 'circle',
        source: 'blocks',
        filter: ['==', ['get', 'id'], ''],
        paint: { ...circle, 'circle-opacity': 0.26, 'circle-stroke-width': 1.5 },
      });
    });

    for (const block of blocks) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = styles.price ?? '';
      el.textContent = block.price;
      el.setAttribute('aria-label', block.label);
      el.addEventListener('mouseenter', () => highlight(block.id));
      el.addEventListener('mouseleave', () => highlight(null));
      el.addEventListener('click', () => select(block.id, reduceMotion));
      markers.set(block.id, el);
      new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -6] })
        .setLngLat([block.center[0], block.center[1]])
        .addTo(map);
    }

    const onPointer = (event: Event) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>(LIST_SELECTOR);
      highlight(event.type === 'pointerover' && card ? (card.dataset.block ?? null) : null);
    };
    const list = document.querySelector('[data-results]');
    list?.addEventListener('pointerover', onPointer);
    list?.addEventListener('pointerleave', onPointer);

    return () => {
      list?.removeEventListener('pointerover', onPointer);
      list?.removeEventListener('pointerleave', onPointer);
      setLinked(null);
      map.remove();
    };
  }, [blocks]);

  return (
    <figure
      className={cn(
        'relative h-full overflow-hidden rounded-lg border border-line bg-tint-sky',
        styles.map,
        className,
      )}
    >
      <div ref={container} role="region" aria-label={text.label} className="h-full w-full" />
      <figcaption className="pointer-events-none absolute top-3 left-3 rounded-full bg-surface/90 px-3 py-1.5 text-xs text-muted">
        {offline ? text.offline : text.approx}
      </figcaption>
    </figure>
  );
}

function boundsOf(blocks: MapBlock[]): [[number, number], [number, number]] {
  const lngs = blocks.map((b) => b.center[0]);
  const lats = blocks.map((b) => b.center[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}
