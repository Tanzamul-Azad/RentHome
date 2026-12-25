import * as THREE from 'three';
import { clamp, damp } from './story';

/** Something in the scene that answers to a pointer. */
export interface Target {
  label: string;
  /** Distance along the ray, or null when the pointer is elsewhere. */
  hit: (ray: THREE.Ray) => number | null;
  press?: () => void;
}

const TURN = 1.15; // radians for a drag across the full stage
const TAP = 7; // pixels a finger may move and still count as a tap

/**
 * Pointer control of the scene. Dragging turns the street with some weight behind it, a mouse
 * leans the view a little, and targets can be pointed at and pressed. Vertical swipes still
 * scroll the page.
 */
export function createReach(canvas: HTMLCanvasElement, camera: THREE.Camera) {
  const listeners = new AbortController();
  const caster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  const orbit = { yaw: 0, pitch: 0, speed: 0 };
  let grip: { id: number; x: number; y: number; at: number; far: number } | null = null;
  let targets: Target[] = [];
  let hovered: Target | null = null;
  let used = false;

  const point = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    cursor.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
  };
  const find = () => {
    caster.setFromCamera(cursor, camera);
    let nearest: { target: Target; distance: number } | null = null;
    for (const target of targets) {
      const distance = target.hit(caster.ray);
      if (distance !== null && (!nearest || distance < nearest.distance))
        nearest = { target, distance };
    }
    return nearest?.target ?? null;
  };
  const show = (target: Target | null) => {
    hovered = target;
    // The page's cursor reads its label from here.
    if (target) canvas.dataset.cursor = target.label;
    else delete canvas.dataset.cursor;
    canvas.dataset.pointing = target?.press ? 'press' : target ? 'drag' : '';
  };
  const listen = <K extends keyof HTMLElementEventMap>(
    type: K,
    handle: (event: HTMLElementEventMap[K]) => void,
  ) => canvas.addEventListener(type, handle, { signal: listeners.signal });

  listen('pointermove', (event) => {
    point(event);
    if (grip?.id === event.pointerId) {
      const { width } = canvas.getBoundingClientRect();
      const [dx, dy] = [event.clientX - grip.x, event.clientY - grip.y];
      const seconds = Math.max(0.008, (event.timeStamp - grip.at) / 1000);
      const turn = (-dx / width) * TURN * Math.PI * 0.5;
      orbit.yaw += turn;
      orbit.pitch = clamp(orbit.pitch + dy * 0.0011, -0.1, 0.3);
      orbit.speed = orbit.speed * 0.6 + (turn / seconds) * 0.4;
      Object.assign(grip, {
        x: event.clientX,
        y: event.clientY,
        at: event.timeStamp,
        far: grip.far + Math.abs(dx) + Math.abs(dy),
      });
      if (grip.far > TAP) used = true;
      return;
    }
    if (event.pointerType !== 'mouse') return;
    lean.toX = cursor.x;
    lean.toY = -cursor.y;
    show(find());
  });
  listen('pointerdown', (event) => {
    if (event.button) return;
    point(event);
    show(find());
    orbit.speed = 0;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, far: 0 };
    if (event.pointerType === 'mouse') canvas.setPointerCapture(event.pointerId);
  });
  listen('pointerup', (event) => {
    if (grip?.id !== event.pointerId) return;
    if (grip.far <= TAP) hovered?.press?.();
    // A finger that rested before lifting leaves no throw.
    if (event.timeStamp - grip.at > 80) orbit.speed = 0;
    grip = null;
    if (event.pointerType !== 'mouse') show(null);
  });
  listen('pointercancel', () => {
    grip = null;
    show(null);
  });
  listen('pointerleave', () => {
    lean.toX = lean.toY = 0;
    if (!grip) show(null);
  });

  return {
    lean,
    orbit,
    setTargets: (next: Target[]) => {
      targets = next;
    },
    isHovered: (target: Target) => hovered === target,
    /** True once the visitor has turned the street, when the hint can go. */
    wasUsed: () => used,
    /** `story` says how fast the scroll story moves: it takes the view back as it goes on. */
    update: (dt: number, story: number) => {
      lean.x = damp(lean.x, lean.toX, 5, dt);
      lean.y = damp(lean.y, lean.toY, 5, dt);
      if (grip) return;
      orbit.yaw += orbit.speed * dt;
      orbit.speed = damp(orbit.speed, 0, 3.4, dt);
      const back = Math.min(6, story * 9);
      orbit.yaw = damp(orbit.yaw, 0, back, dt);
      orbit.pitch = damp(orbit.pitch, 0, back, dt);
    },
    dispose: () => listeners.abort(),
  };
}
