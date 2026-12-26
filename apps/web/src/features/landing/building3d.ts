import * as THREE from 'three';
import { BLOCK, buildBlock, type Block } from './scene/block';
import './scene/film';
import { createDaylight } from './scene/daylight';
import type { Finish } from './scene/finish';
import { createPalette, type Palette } from './scene/palette';
import { loadSky } from './scene/pictures';
import { createShapes } from './scene/parts';
import { createReach, type Target } from './scene/reach';
import { clamp, damp, ease, lerp, type SceneOptions, type Story } from './scene/story';
import { buildStreet, type Street } from './scene/street';

const FIELD_OF_VIEW = 26;
/** The camera's place around the block, before the story and the visitor turn it. */
const [MIN_ANGLE, MAX_ANGLE] = [-0.62, 1.56]; // The sides where no neighbour blocks the view.
const HOME_ANGLE = 0.62;
const SLOW_FRAME = 20; // milliseconds
const { width: W, depth: D, floors: FLOORS, plinth, parking, floor: H } = BLOCK;

/**
 * The 3D street in the "how we check" chapter. It is set up in small pieces between the visitor's
 * movements, draws only while it is on screen, and is never loaded for reduced motion or Save-Data.
 */
export function mountBuilding(canvas: HTMLCanvasElement, S: Story, options: SceneOptions = {}) {
  const light = !!options.mobile;
  const stage = canvas.parentElement;
  let live = true;
  let stop: () => void = () => undefined;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    // Without a graphics card one picture holds the page for seconds: the photo stands in instead.
    failIfMajorPerformanceCaveat: true,
  });
  // Asking for errors makes the page wait for the graphics card, once per shader.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
  renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2));
  renderer.toneMapping = THREE.CustomToneMapping; // see scene/film.ts
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The sun moves only with the story, so shadows are drawn again only when something did.
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0xffffff, 30, 70);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 200);
  const daylight = createDaylight(scene, light);

  const turn = async () => {
    await (options.turn?.() ?? new Promise((resolve) => setTimeout(resolve)));
    if (!live) throw new Error('The scene was removed.');
  };

  const assemble = async () => {
    // The sun and the sky light are enough when the reflections do not arrive.
    const sky = loadSky().catch(() => null);
    const palette = await createPalette(renderer, light, turn);
    const shapes = createShapes(!light);
    const block = await buildBlock(shapes, palette, turn);
    scene.add(block.group);
    const street = await buildStreet(shapes, palette, light, turn);
    scene.add(street.group);
    scene.environment = await sky; // It decides which shaders are needed.
    let finish: Finish | null = null;
    if (!light) {
      const { createFinish } = await import('./scene/finish');
      await turn();
      finish = createFinish(renderer, scene, camera);
    }
    await warmUp(renderer, scene, camera, finish, turn);
    await turn();
    stop = play(
      { canvas, stage, renderer, scene, camera, fog, daylight, palette, S, options },
      block,
      street,
      finish,
    );
  };

  return {
    /** Settles when the street can be shown, and fails when it cannot. */
    ready: assemble(),
    dispose: () => {
      live = false;
      stop();
      scene.environment?.dispose();
      const owned = new Set<{ dispose: () => void }>(picturesIn(scene));
      for (const mesh of meshesIn(scene)) {
        owned.add(mesh.geometry);
        for (const material of [mesh.material, mesh.customDepthMaterial].flat())
          if (material) owned.add(material);
      }
      for (const item of owned) item.dispose();
      daylight.sun.dispose();
      renderer.dispose();
    },
  };
}

function meshesIn(scene: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  scene.traverse((node) => {
    if (node instanceof THREE.Mesh) meshes.push(node);
  });
  return meshes;
}

function picturesIn(scene: THREE.Object3D) {
  const pictures = new Set<THREE.Texture>();
  for (const mesh of meshesIn(scene))
    for (const material of [mesh.material].flat())
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) pictures.add(value);
  return pictures;
}

const PIECE = 6; // meshes

/**
 * Hands pictures, shaders and shapes to the graphics card a few at a time and out of sight.
 * Left to the first frame, all of it would arrive at once and stop the page.
 */
async function warmUp(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  finish: Finish | null,
  turn: () => Promise<void>,
) {
  for (const picture of picturesIn(scene)) {
    await turn();
    renderer.initTexture(picture);
  }
  const meshes = meshesIn(scene);
  const pieces = Array.from({ length: Math.ceil(meshes.length / PIECE) }, (_, i) =>
    meshes.slice(i * PIECE, (i + 1) * PIECE),
  );
  // Shaders differ between the canvas and an off-screen buffer. Compile for the one in use.
  const into = <T>(work: () => T) => {
    renderer.setRenderTarget(finish?.target ?? null);
    const result = work();
    renderer.setRenderTarget(null);
    return result;
  };
  const compiled: Promise<unknown>[] = [];
  for (const piece of pieces) {
    await turn();
    for (const mesh of piece) compiled.push(into(() => renderer.compileAsync(mesh, camera, scene)));
  }
  if (finish) {
    await turn();
    compiled.push(finish.compile());
  }
  await Promise.all(compiled);

  for (const mesh of meshes) mesh.layers.disableAll();
  for (const piece of pieces) {
    await turn();
    for (const mesh of piece) {
      mesh.layers.enable(0);
      mesh.frustumCulled = false;
    }
    renderer.shadowMap.needsUpdate = true;
    into(() => renderer.render(scene, camera));
    for (const mesh of piece) {
      mesh.layers.disableAll();
      mesh.frustumCulled = true;
    }
  }
  for (const mesh of meshes) mesh.layers.enable(0);
}

interface Stage {
  canvas: HTMLCanvasElement;
  stage: HTMLElement | null;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  fog: THREE.Fog;
  daylight: ReturnType<typeof createDaylight>;
  palette: Palette;
  S: Story;
  options: SceneOptions;
}

/** Runs the scene until the returned function is called. */
function play(
  { canvas, stage, renderer, scene, camera, fog, daylight, palette, S, options }: Stage,
  block: Block,
  street: Street,
  firstFinish: Finish | null,
) {
  const light = !!options.mobile;
  const warm = new THREE.Color(0xffb45e);
  const free = Object.values(block.free);
  const focus = block.free['F-3-0'];
  const reach = createReach(canvas, camera);
  const labels = { drag: '', open: '', lamp: '', ...canvas.dataset };
  const hint = stage?.querySelector<HTMLElement>('.how-hint');
  const dusk = stage?.querySelector<HTMLElement>('.how-dusk');
  let finish = firstFinish;
  let ratio = renderer.getPixelRatio();
  let [width, height] = [0, 0];

  const view = { rot: S.rot, zoom: S.zoom, shift: S.shift, dive: 0, spread: 0, build: 0, open: 0 };
  let [glow, focused, time, last, fanSpeed] = [0, 0, 0, performance.now(), 0];
  let [lampOn, lampLevel, shadowKey] = [1, 1, ''];
  const pulled = block.storeys.map(() => 0);
  const lit = free.map(() => 0);

  const resize = () => {
    [width, height] = [canvas.clientWidth, canvas.clientHeight];
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    finish?.resize(width, height, ratio);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  // What a pointer can do: open a free flat, pull a floor out, switch the lamp, turn the street.
  const [box, spot, normal] = [new THREE.Box3(), new THREE.Vector3(), new THREE.Vector3()];
  const lampBall = new THREE.Sphere(new THREE.Vector3(), 0.16);
  const along = (ray: THREE.Ray, shape: THREE.Box3) => {
    const at = ray.intersectBox(shape, spot);
    return at ? at.distanceTo(ray.origin) : null;
  };
  const windows = free.map<Target>((pane) => ({
    label: labels.open,
    press: () => canvas.dispatchEvent(new CustomEvent('open-flat', { bubbles: true })),
    hit: (ray) => {
      if (S.glow < 0.4 || S.dive > 0.2 || S.explode > 0.2) return null;
      pane.getWorldDirection(normal);
      if (normal.dot(ray.direction) > -0.05) return null;
      const distance = along(ray, box.setFromObject(pane).expandByScalar(0.12));
      return distance === null ? null : distance - 2;
    },
  }));
  const floors = block.storeys.slice(0, FLOORS).map<Target>((storey, f) => ({
    label: labels.drag,
    hit: (ray) => {
      if (S.explode < 0.6) return null;
      const bottom = plinth + parking + f * H + storey.position.y;
      box.min.set(-W / 2 - 0.1, bottom, -D / 2 - 0.1 + storey.position.z);
      box.max.set(W / 2 + 0.1, bottom + H, D / 2 + 0.7 + storey.position.z);
      return along(ray, box);
    },
  }));
  const lamp: Target = {
    label: labels.lamp,
    press: () => {
      lampOn = 1 - lampOn;
    },
    hit: (ray) => {
      if (S.open < 0.6 || S.dive < 0.6) return null;
      block.room.lamp.shade.getWorldPosition(lampBall.center);
      return ray.intersectsSphere(lampBall) ? 0 : null;
    },
  };
  const whole: Target = {
    label: labels.drag,
    hit: (ray) => {
      if (S.build < 0.95 || S.dive > 0.3) return null;
      box.min.set(-W / 2 - 0.7, 0, -D / 2 - 0.7);
      box.max.set(W / 2 + 0.7, plinth + parking + FLOORS * H + 1.8 + S.explode * 4, D / 2 + 1.2);
      const distance = along(ray, box);
      return distance === null ? null : distance + 6;
    },
  };
  reach.setTargets([lamp, ...windows, ...floors, whole]);

  const project = (object: THREE.Object3D) => {
    object.getWorldPosition(spot).project(camera);
    return { x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height };
  };

  const moveModel = (dt: number) => {
    const built = ease(view.build);
    street.rising.forEach((group, i) => {
      const size = (group.userData.size ??= group.scale.x) as number;
      group.scale.y = size * Math.max(0.001, ease(view.build * 1.6 - 0.15 - (i % 6) * 0.06));
    });
    const spread = ease(view.spread);
    block.storeys.forEach((storey, f) => {
      const down = ease(view.build * (FLOORS + 2) - f);
      const target = floors[f] && reach.isHovered(floors[f]) ? 0.8 : 0;
      pulled[f] = damp(pulled[f] ?? 0, target, 7, dt);
      storey.position.y = (1 - down) * (2.6 + f * 0.7) + spread * f * 0.62;
      storey.position.z = (storey === block.openStorey ? spread * 1.15 : 0) + pulled[f]!;
    });
    block.hinge.rotation.y = -ease(view.open) * 1.82;
    return built;
  };

  const moveLight = (dt: number) => {
    const evening = ease(glow) * (1 - 0.45 * ease(S.cost));
    const moved = daylight.set(evening, palette.lamp);
    if (dusk) dusk.style.opacity = evening.toFixed(3);
    lampLevel = damp(lampLevel, lampOn, 9, dt);
    const inside = ease(view.open);
    block.roomLight.intensity = inside * lerp(0.5, 1.5, lampLevel);
    block.room.lamp.light.intensity = inside * lampLevel * 0.5;
    block.room.lamp.shade.material.emissiveIntensity = 0.08 + lampLevel * 1.1;
    free.forEach((pane, i) => {
      const hovered = reach.isHovered(windows[i]!) ? 1 : 0;
      lit[i] = damp(lit[i] ?? 0, hovered, 8, dt);
      const share = pane === focus ? 1 + focused * 0.4 : 1 - focused * 0.4;
      pane.material.emissive
        .copy(warm)
        .multiplyScalar(
          glow * share * (1.7 + lit[i]! * 1.5) * (1 - 0.7 * view.open * +(pane === focus)),
        );
    });
    return moved;
  };

  const [target, inRoom] = [new THREE.Vector3(), new THREE.Vector3()];
  const moveCamera = (built: number) => {
    const [dive, spread] = [ease(view.dive), ease(view.spread)];
    const { lean, orbit } = reach;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const outside =
      Math.max((6.1 + spread * 2.3) / half, 4.5 / (half * camera.aspect)) *
      view.zoom *
      (light ? 1.08 : 1);
    const inside = Math.max(1.22 / half, 1.12 / (half * camera.aspect));
    const distance = outside * Math.pow(inside / outside, dive);
    const free = 1 - dive * 0.72;
    const home = HOME_ANGLE - view.rot;
    // Past the last open view a drag adds nothing, so turning back answers at once.
    orbit.yaw = clamp(orbit.yaw, (home - MAX_ANGLE) / free, (home - MIN_ANGLE) / free);
    const angle = clamp(home - (orbit.yaw + lean.x * 0.12) * free, MIN_ANGLE, MAX_ANGLE);
    // A crane shot: it starts above the plot and comes down to the street as the block stands up.
    const crane = lerp(0.13, 0.055, dive) + (1 - built) * 0.2 + spread * (1 - dive) * 0.13;
    const rise = clamp(crane + (orbit.pitch + lean.y * 0.025) * free, 0.03, 0.55);
    target.set(0, 4.95 + S.lift + spread * 1.8, 0);
    block.anchors.room.getWorldPosition(inRoom);
    target.lerp(inRoom, dive);
    camera.position.set(
      target.x + Math.sin(angle) * distance * Math.cos(rise),
      target.y + Math.sin(rise) * distance,
      target.z + Math.cos(angle) * distance * Math.cos(rise),
    );
    camera.lookAt(target);
    fog.near = distance + (light ? 1 : 3);
    fog.far = distance + (light ? 20 : 33);
    const [x, y] = [-view.shift * width * (0.2 + 0.024 * dive), light ? height * 0.09 : 0];
    if (x || y) camera.setViewOffset(width, height, x, y, width, height);
    else camera.clearViewOffset();
    camera.updateMatrixWorld();
  };

  // Weak graphics chips get a simpler picture instead of a slower one.
  const paces: number[] = [];
  const watchPace = (ms: number) => {
    if (paces.push(ms) < 48) return;
    const middle = paces.sort((p, q) => p - q)[24]!;
    paces.length = 0;
    if (middle < SLOW_FRAME) return;
    if (ratio > 1) ratio = Math.max(1, ratio - 0.5);
    else if (finish) {
      finish.dispose();
      finish = null;
    } else return;
    resize();
  };

  let [running, request] = [false, 0];
  const frame = () => {
    request = running ? requestAnimationFrame(frame) : 0;
    if (document.hidden || !width || !height) return;
    const now = performance.now();
    const pause = now - last;
    const dt = Math.min(0.05, pause / 1000);
    last = now;
    time += dt;

    // The story arrives in scroll steps. A little weight turns it into one camera move.
    const before = view.rot + view.dive + view.spread + view.build;
    view.rot = damp(view.rot, S.rot, 9, dt);
    view.zoom = damp(view.zoom, S.zoom, 9, dt);
    view.shift = damp(view.shift, S.shift, 9, dt);
    view.dive = damp(view.dive, S.dive, 9, dt);
    view.spread = damp(view.spread, S.explode, 9, dt);
    view.build = damp(view.build, S.build, 12, dt);
    view.open = damp(view.open, S.open, 9, dt);
    glow = damp(glow, S.glow, 9, dt);
    focused = damp(focused, S.focus, 9, dt);
    const pace = Math.abs(view.rot + view.dive + view.spread + view.build - before) / (dt || 1);
    reach.update(dt, pace);

    const built = moveModel(dt);
    const sunMoved = moveLight(dt);
    street.move(time);
    fanSpeed = damp(fanSpeed, view.open > 0.3 ? 6.5 : 0, 1.2, dt);
    block.room.fan.rotation.y += fanSpeed * dt;
    block.laundry.rotation.x = 0.05 * Math.sin(time * 1.1) + 0.025 * Math.sin(time * 2.3);
    moveCamera(built);

    const key = [view.build, view.open, view.spread, ...pulled].map((v) => v.toFixed(3)).join();
    if (sunMoved || key !== shadowKey) {
      shadowKey = key;
      renderer.shadowMap.needsUpdate = true;
    }
    if (finish) finish.render();
    else renderer.render(scene, camera);
    if (pause < 120) watchPace(pause);

    hint?.classList.toggle('on', S.build > 0.98 && S.dive < 0.2 && !reach.wasUsed());
    options.onFrame?.({
      room: project(block.anchors.room),
      cost: project(block.anchors.cost),
      vacant: free.map(project),
    });
  };
  const setRunning = (on: boolean) => {
    if (on === running) return;
    running = on;
    last = performance.now();
    if (on && !request) frame();
  };
  const size = new ResizeObserver(resize);
  const sight = new IntersectionObserver(([entry]) => setRunning(!!entry?.isIntersecting), {
    rootMargin: '100px',
  });
  resize();
  frame(); // The first full picture is the slowest one, so it is drawn before anyone sees it.
  size.observe(canvas);
  sight.observe(canvas);
  canvas.dataset.ready = '';

  return () => {
    setRunning(false);
    cancelAnimationFrame(request);
    size.disconnect();
    sight.disconnect();
    reach.dispose();
    finish?.dispose();
    delete canvas.dataset.ready;
  };
}
