/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-unused-expressions -- ported prototype module, see below */
// @ts-nocheck -- legacy prototype scene graph with dynamically assembled groups. New modelling helpers live in typed architecture.ts.
// Ground-floor parking on pilotis, sunshades over every window, grilled balconies,
// a stair room and black water tanks on the roof. Each floor is its own group so
// the model can assemble, open one flat like a cabinet and split into floors. Landing page only: loaded after
// first paint, paused off-screen, never loaded for reduced motion or Save-Data.
// 'three' and 'three/addons/' resolve to the npm package, so the add-ons share this instance.
// Realism: CC0 photo-scanned textures and a sky HDRI from Poly Haven (polyhaven.com, CC0), hotlinked;
// ambient occlusion on desktop. Phone gets the light set (colour maps only, a procedural environment, no AO).
import * as THREE from 'three';
import { batchArchitecture, furnishRoom, surface } from './architecture';
const PH = 'https://dl.polyhaven.org/file/ph-assets/';

export function mountBuilding(canvas, S, opts = {}) {
  let disposed = false;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, opts.mobile ? 1.25 : 1.6)); // performance budget, DESIGN_DIRECTION 4.5.1
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xedf2f9, 30, 74); // far street melts into the page tint
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);

  const hemi = new THREE.HemisphereLight(0xeef3fa, 0xe8e0d4, 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2be, 2.75);
  const pmrem = new THREE.PMREMGenerator(renderer);
  // phone: upload each photo texture and compile the environment-lit shaders in idle time, while the
  // reader is still above the chapter; otherwise all of it lands in the first visible frame (a ~100 ms stall mid-scroll)
  const idle = (cb) =>
    (window.requestIdleCallback || setTimeout)(() => {
      if (!disposed) cb();
    });
  let environment = null;
  const useEnv = (target) => {
    environment = target;
    scene.environment = target.texture;
    scene.environmentIntensity = 0.58;
    hemi.intensity = 0.84;
    idle(() => renderer.compileAsync(scene, camera));
  };
  if (new URLSearchParams(location.search).get('env') !== '0') {
    if (opts.mobile) {
      void import('three/addons/environments/RoomEnvironment.js')
        .then(({ RoomEnvironment }) => {
          if (disposed) return;
          const studio = new RoomEnvironment();
          useEnv(pmrem.fromScene(studio, 0.04));
          studio.dispose();
        })
        .catch(() => {
          /* Hemisphere and sun remain available. */
        });
    } else {
      void import('three/addons/loaders/HDRLoader.js')
        .then(({ HDRLoader }) =>
          new HDRLoader().load(
            PH + 'HDRIs/hdr/1k/qwantani_noon_puresky_1k.hdr',
            (hdr) => {
              if (!disposed) useEnv(pmrem.fromEquirectangular(hdr));
              hdr.dispose();
            },
            undefined,
            () => {},
          ),
        )
        .catch(() => {
          /* Keep the daylight rig if the HDR is unavailable. */
        });
    }
  }
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const scans = new Map();
  const bases = new Map();
  const images = new THREE.ImageLoader();
  images.setCrossOrigin('anonymous');
  // Keep a complete texture bound while the optional remote image is loading. Never sample
  // an empty GPU texture (black diffuse maps and broken normals on a slow connection).
  const ph = (id, kind, rx, ry = rx) => {
    const name = id + '-' + kind;
    const key = name + '-' + rx + '-' + ry;
    if (scans.has(key)) return scans.get(key);
    let record = bases.get(name);
    if (!record) {
      const base =
        kind === 'diff'
          ? surface(id)
          : new THREE.Texture(new ImageData(new Uint8ClampedArray([128, 128, 255, 255]), 1, 1));
      base.wrapS = base.wrapT = THREE.RepeatWrapping;
      base.anisotropy = aniso;
      record = { base, maps: [] };
      bases.set(name, record);
      images.load(
        `${PH}Textures/jpg/1k/${id}/${id}_${kind}_1k.jpg`,
        (image) => {
          if (disposed) return;
          idle(() => {
            record.base.source = new THREE.Source(image);
            for (const texture of record.maps) {
              texture.source = record.base.source;
              texture.needsUpdate = true;
              renderer.initTexture(texture);
            }
          });
        },
        undefined,
        () => {
          /* Keep the locally textured material. */
        },
      );
    }
    const texture = record.base.clone();
    texture.repeat.set(rx, ry);
    texture.needsUpdate = true;
    record.maps.push(texture);
    scans.set(key, texture);
    return texture;
  };
  const scan = (id, hex, k, rx, ry = rx, rough = 0.92) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).multiplyScalar(k),
      roughness: rough,
      map: ph(id, 'diff', rx, ry),
      ...(opts.mobile
        ? {}
        : { normalMap: ph(id, 'nor_gl', rx, ry), normalScale: new THREE.Vector2(0.52, 0.52) }),
    });
  sun.position.set(-12, 13, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(opts.mobile ? 1024 : 2048, opts.mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 17, bottom: -9, near: 1, far: 70 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xd6e2f4, 0.8);
  rim.position.set(11, 5, -8);
  scene.add(rim);

  const winTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 176;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 40, 176);
    sky.addColorStop(0, '#8FA6BF');
    sky.addColorStop(0.45, '#3E5168');
    sky.addColorStop(1, '#2A3647');
    g.fillStyle = '#D9DCDE';
    g.fillRect(0, 0, 256, 176); // aluminium frame
    g.fillStyle = sky;
    g.fillRect(12, 12, 112, 152);
    g.fillRect(132, 12, 112, 152);
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.beginPath();
    g.moveTo(30, 12);
    g.lineTo(70, 12);
    g.lineTo(28, 164);
    g.lineTo(12, 164);
    g.lineTo(12, 80);
    g.fill();
    g.fillStyle = 'rgba(235,228,214,.55)';
    g.fillRect(132, 12, 34, 152); // a curtain drawn on one side
    g.strokeStyle = '#1F252D';
    g.lineWidth = 3; // the square security grill most Dhaka windows have
    for (let x = 6; x < 256; x += 26) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 176);
      g.stroke();
    }
    for (let y = 6; y < 176; y += 34) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 0.89, 1 / 0.62);
    t.anisotropy = 4;
    return t;
  })();
  const clay = scan('white_stucco', 0xf6f1ea, 1.35, 0.55);
  const clayDark = scan('concrete_pavement', 0xe0dad0, 2.3, 0.4);
  const glass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: winTex,
    roughness: 0.18,
    metalness: 0.05,
  });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55 });
  const warm = new THREE.Color(0xffb25a);
  const accent = scan('white_stucco', 0xc4836a, 1.35, 0.55); // painted balcony fronts
  const wallMat = scan('white_stucco', 0xe2d5c3, 1.35, 0.55);
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.5, metalness: 0.3 });
  const leafA = new THREE.MeshStandardMaterial({ color: 0x6e9a5c, roughness: 0.85 });
  const leafB = new THREE.MeshStandardMaterial({ color: 0x547f49, roughness: 0.85 });
  const pot = new THREE.MeshStandardMaterial({ color: 0xb9694b, roughness: 0.9 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xdce0e4, roughness: 0.6 });

  const root = new THREE.Group();
  scene.add(root);
  const B = new THREE.Group();
  root.add(B);
  const roomWall = new THREE.MeshStandardMaterial({ color: 0xf6ebdd, roughness: 0.9 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xb4a08b, roughness: 0.84 });
  const shutter = new THREE.MeshStandardMaterial({ color: 0x5b6c68, roughness: 0.8 });
  let lamp;
  const add = (geo, mat, x, y, z, parent = B) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  // UVs in metres-ish units (1 = one model unit), so a texture keeps the same scale on every box
  const box = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d),
      uv = g.attributes.uv,
      dims = [
        [d, h],
        [d, h],
        [w, d],
        [w, d],
        [w, h],
        [w, h],
      ];
    for (let f = 0; f < 6; f++)
      for (let i = 0; i < 4; i++) {
        const k = f * 4 + i;
        uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]);
      }
    return g;
  };
  const tmpM = new THREE.Matrix4();

  const W = 5.2,
    D = 3.8,
    H = 1.12,
    N = 6,
    G = 1.25,
    P = 0.16;
  add(box(W + 1.4, P, D + 1.4), clayDark, 0, P / 2, 0);
  for (const x of [-W / 2 + 0.16, 0, W / 2 - 0.16])
    for (const z of [-D / 2 + 0.16, D / 2 - 0.16]) add(box(0.26, G, 0.26), clay, x, P + G / 2, z);
  // boundary wall with a coping and a steel gate on the front, as on most Dhaka plots
  const PW = (W + 1.4) / 2,
    PD = (D + 1.4) / 2,
    wh = 0.78;
  const wall = (w, d, x, z) => {
    add(box(w, wh, d), wallMat, x, P + wh / 2, z);
    add(box(w + 0.06, 0.05, d + 0.06), clay, x, P + wh + 0.025, z);
  };
  wall(2 * PW, 0.1, 0, -PD);
  wall(0.1, 2 * PD, -PW, 0);
  wall(0.1, 2 * PD, PW, 0);
  wall(PW + 0.9, 0.1, (-PW + 0.9) / 2, PD);
  wall(PW - 2.5, 0.1, (PW + 2.5) / 2, PD);
  add(box(1.6, 0.86, 0.04), metal, 1.7, P + 0.43, PD);
  for (let b = 0; b < 3; b++) add(box(1.6, 0.03, 0.05), clay, 1.7, P + 0.2 + b * 0.28, PD + 0.01);
  // a car parked under the building
  const car = new THREE.Group();
  car.position.set(-1.0, P, 0.35);
  B.add(car);
  const carMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f2,
    roughness: 0.35,
    metalness: 0.15,
  });
  add(box(1.55, 0.32, 0.72), carMat, 0, 0.3, 0, car);
  add(box(0.86, 0.28, 0.64), carMat, -0.08, 0.6, 0, car);
  add(box(0.88, 0.22, 0.66), glass, -0.08, 0.6, 0, car);
  for (const [x, z] of [
    [-0.5, 0.36],
    [0.5, 0.36],
    [-0.5, -0.36],
    [0.5, -0.36],
  ]) {
    const t = add(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16), metal, x, 0.15, z, car);
    t.rotation.x = Math.PI / 2;
  }

  const vacantKeys = new Set(['F-3-0', 'R-1-1', 'F-5-1', 'L-4-0']);
  const vacant = {}; // key -> mesh

  let P_ = B; // current parent while building a floor
  const FF = 3; // the flat that opens
  const win = (face, f, i, x, y, z, parent = P_) => {
    const key = `${face}-${f}-${i}`;
    const along = face === 'F' || face === 'K';
    const g = along ? box(0.92, 0.62, 0.05) : box(0.05, 0.62, 0.86);
    const mat = vacantKeys.has(key) ? glass.clone() : glass;
    const m = add(g, mat, x, y, z, parent);
    if (vacantKeys.has(key)) vacant[key] = m;
    // sunshade (chajja)
    const s = along ? box(1.16, 0.05, 0.32) : box(0.32, 0.05, 1.08);
    const off = 0.15;
    const sx = face === 'R' ? x + off : face === 'L' ? x - off : x;
    const sz = face === 'F' ? z + off : face === 'K' ? z - off : z;
    add(s, clay, sx, y + 0.38, sz, parent);
    // Projecting sill and a fine metal reveal catch the afternoon sun.
    add(along ? box(1.01, 0.038, 0.146) : box(0.146, 0.038, 0.97), trim, x, y - 0.325, z, parent);
    for (const side of [-1, 1]) {
      add(
        along ? box(0.037, 0.64, 0.084) : box(0.084, 0.64, 0.037),
        metal,
        x + (along ? side * 0.46 : 0),
        y,
        z + (along ? 0 : side * 0.43),
        parent,
      );
    }
  };

  const y0 = P + G;
  const floors = [];
  const CW = 1.78,
    CD = 1.7; // cavity of the flat that opens: width (x) and depth (z)
  const cx0 = -W / 2,
    cz0 = D / 2 - CD; // cavity spans x [cx0, cx0+CW], z [cz0, D/2]
  let hinge = null,
    roomLight = null,
    roomAnchor = null,
    costAnchor = null;
  for (let f = 0; f < N; f++) {
    const y = y0 + f * H;
    const FG = new THREE.Group();
    B.add(FG);
    floors.push(FG);
    P_ = FG;
    const hb = H - 0.12,
      yb = y + 0.12;
    add(box(W + 0.26, 0.12, D + 0.26), clay, 0, y + 0.06, 0, FG);
    const wy = y + 0.12 + (H - 0.12) * 0.52;
    if (f === FF) {
      // body with a room-sized cavity in the front-left corner
      add(box(W, hb, D - CD), clay, 0, yb + hb / 2, -CD / 2, FG);
      add(box(W - CW, hb, CD), clay, CW / 2, yb + hb / 2, D / 2 - CD / 2, FG);
      add(box(0.06, hb, CD), clay, cx0 + 0.03, yb + hb / 2, D / 2 - CD / 2, FG); // side wall
      // warm interior skin
      add(
        box(CW - 0.06, hb - 0.02, 0.02),
        roomWall,
        cx0 + CW / 2 + 0.03,
        yb + hb / 2,
        cz0 + 0.011,
        FG,
      );
      add(box(0.02, hb - 0.02, CD), roomWall, cx0 + CW - 0.011, yb + hb / 2, D / 2 - CD / 2, FG);
      add(box(0.02, hb - 0.02, CD), roomWall, cx0 + 0.07, yb + hb / 2, D / 2 - CD / 2, FG);
      lamp = furnishRoom(FG, cx0, yb, cz0);
      roomLight = new THREE.PointLight(0xffe3bf, 0, 2.46, 1.7);
      roomLight.position.set(cx0 + CW / 2, yb + hb - 0.25, cz0 + CD / 2);
      FG.add(roomLight);
      roomAnchor = new THREE.Object3D();
      roomAnchor.position.set(cx0 + CW / 2, yb + hb * 0.55, cz0 + CD * 0.55);
      FG.add(roomAnchor);
      costAnchor = new THREE.Object3D();
      costAnchor.position.set(W / 2, yb + hb * 0.6, D / 2);
      FG.add(costAnchor);
      // the front wall of the flat, hinged on its left edge; carries its window and sunshade
      hinge = new THREE.Group();
      hinge.position.set(cx0, 0, D / 2);
      FG.add(hinge);
      add(box(CW, hb, 0.08), clay, CW / 2, yb + hb / 2, -0.04, hinge);
      add(box(CW - 0.04, hb - 0.04, 0.01), roomWall, CW / 2, yb + hb / 2, -0.085, hinge);
      win('F', f, 0, -1.65 - cx0, wy, 0.02, hinge);
    } else {
      add(box(W, hb, D), clay, 0, yb + hb / 2, 0, FG);
      win('F', f, 0, -1.65, wy, D / 2 + 0.02);
    }
    win('F', f, 1, 0, wy, D / 2 + 0.02);
    // grilled balcony in the right bay of the front
    add(box(0.86, 0.86, 0.05), glass, 1.65, y + 0.12 + 0.45, D / 2 + 0.02, FG);
    add(box(1.32, 0.07, 0.58), clay, 1.65, y + 0.155, D / 2 + 0.29, FG);
    add(box(1.32, 0.36, 0.06), accent, 1.65, y + 0.37, D / 2 + 0.55, FG);
    // Vary the balcony planting, rails, drainage and sun screens across the floors.
    add(box(1.36, 0.04, 0.094), trim, 1.65, y + 0.555, D / 2 + 0.55, FG);
    add(box(0.064, 1, 0.068), trim, 0.81, y + 0.62, D / 2 + 0.018, FG);
    add(box(0.064, 1, 0.068), trim, -0.73, y + 0.62, D / 2 + 0.018, FG);
    add(box(0.061, 1, 0.062), metal, W / 2 + 0.043, y + 0.62, 1.59, FG);
    for (const side of [-1, 1]) {
      add(box(0.035, 0.79, 0.035), metal, 1.65 + side * 0.64, y + 0.585, D / 2 + 0.55, FG);
      add(box(0.035, 0.035, 0.55), metal, 1.65 + side * 0.64, y + 0.97, D / 2 + 0.274, FG);
    }
    for (let j = 0; j < (f % 2 ? 2 : 1); j++) {
      const px = 1.65 + (j ? -0.45 : 0.45) * (f % 3 ? 1 : -1);
      add(new THREE.CylinderGeometry(0.095, 0.06, 0.187, 14), pot, px, y + 0.285, D / 2 + 0.37, FG);
      for (let k = 0; k < 9; k++) {
        const angle = k * 2.4 + f;
        const length = 0.15 + 0.048 * Math.cos(angle * 3);
        const leaf = add(
          new THREE.SphereGeometry(1, 6, 4),
          k % 2 ? leafB : leafA,
          px + 0.08 * Math.sin(angle),
          y + 0.49 + length * 0.6,
          D / 2 + 0.35 + 0.08 * Math.cos(angle),
          FG,
        );
        leaf.scale.set(0.044, length, 0.038);
        leaf.rotation.set(0.67 * Math.cos(angle), 0, -0.7 * Math.sin(angle));
      }
    }
    if (f % 2 === 0) {
      add(box(0.185, 0.29, 0.44), acMat, W / 2 + 0.11, y + 0.42, 0, FG);
      const fan = add(
        new THREE.CylinderGeometry(0.115, 0.115, 0.022, 18),
        metal,
        W / 2 + 0.21,
        y + 0.42,
        0,
        FG,
      );
      fan.rotation.z = Math.PI / 2;
      for (let k = -2; k <= 2; k++)
        add(box(0.012, 0.012, 0.21), acMat, W / 2 + 0.226, y + 0.42 + k * 0.037, 0, FG);
    } else {
      for (let i = 0; i < 6; i++)
        add(box(0.165, 0.028, 0.72), shutter, W / 2 + 0.1, y + 0.66 + 0.066 * i, -0.91, FG);
    }
    for (let b = 0; b < 7; b++)
      add(box(0.025, 0.42, 0.025), tankMat, 1.65 - 0.6 + b * 0.2, y + 0.76, D / 2 + 0.55, FG);
    add(box(1.32, 0.03, 0.04), tankMat, 1.65, y + 0.97, D / 2 + 0.55, FG);
    win('R', f, 0, W / 2 + 0.02, wy, -0.9);
    win('R', f, 1, W / 2 + 0.02, wy, 0.9);
    win('L', f, 0, -W / 2 - 0.02, wy, -0.9);
    win('L', f, 1, -W / 2 - 0.02, wy, 0.9);
    win('K', f, 0, -1.2, wy, -D / 2 - 0.02);
    win('K', f, 1, 1.2, wy, -D / 2 - 0.02);
  }
  const yr = y0 + N * H;
  const RG = new THREE.Group();
  B.add(RG);
  floors.push(RG);
  P_ = RG;
  add(box(W + 0.26, 0.12, D + 0.26), clay, 0, yr + 0.06, 0, RG);
  for (const [w, d, x, z] of [
    [W + 0.26, 0.08, 0, D / 2 + 0.09],
    [W + 0.26, 0.08, 0, -D / 2 - 0.09],
    [0.08, D + 0.26, W / 2 + 0.09, 0],
    [0.08, D + 0.26, -W / 2 - 0.09, 0],
  ])
    add(box(w, 0.48, d), clay, x, yr + 0.36, z, RG);
  add(box(1.5, 1.05, 1.35), clay, -1.25, yr + 0.12 + 0.525, -0.7, RG);
  const tankY = yr + 0.12 + 1.05;
  add(box(1.68, 0.062, 1.51), trim, -1.25, tankY, -0.7, RG);
  add(box(0.46, 0.81, 0.07), shutter, -1.19, yr + 0.52, 0.003, RG);
  for (const x of [-1.62, -0.88]) {
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 28), tankMat, x, tankY + 0.34, -0.7, RG);
    add(new THREE.CylinderGeometry(0.155, 0.245, 0.07, 24), tankMat, x, tankY + 0.678, -0.7, RG);
    for (let k = 0; k < 5; k++)
      add(
        new THREE.CylinderGeometry(0.315, 0.315, 0.033, 24),
        tankMat,
        x,
        tankY + 0.096 + k * 0.121,
        -0.7,
        RG,
      );
  }
  for (let k = 0; k < 4; k++)
    add(box(0.015, 0.015, 2.2), tankMat, 0.9 + k * 0.32, yr + 0.62, 0.2, RG); // clothesline

  // ---- the street around it: ground, road, neighbours, trees, lamps, traffic ----
  const E = new THREE.Group();
  root.add(E);
  const flat = (w, d, mat, x, z, y = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    E.add(m);
    return m;
  };
  flat(160, 160, scan('plastered_wall', 0xe9e4db, 1.8, 160 / 3), 0, 0);
  const RZ = 5.6; // road centre, in front of the gate
  const asphalt = (rx, ry) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xc8ccd0).multiplyScalar(1.7),
      roughness: 0.95,
      map: ph('asphalt_04', 'diff', rx, ry),
    });
  flat(160, 3.0, asphalt(40, 0.75), 0, RZ, 0.004);
  const kerb = scan('concrete_pavement', 0xefe9de, 2.3, 0.5);
  // corner plot: the camera looks from the front and the right, so those sides stay open (road + lane);
  // the neighbours stand behind and to the left, where they frame the block instead of hiding it
  const LX = 6.2; // side lane centre
  add(box(85, 0.08, 1.1), kerb, -80 + 85 / 2, 0.04, RZ - 2.05, E);
  add(box(72.6, 0.08, 1.1), kerb, 7.4 + 72.6 / 2, 0.04, RZ - 2.05, E);
  add(box(160, 0.08, 1.4), kerb, 0, 0.04, RZ + 2.2, E);
  flat(2.4, 54.1, asphalt(0.6, 13.5), LX, (RZ - 1.5 - 50) / 2, 0.004);
  add(box(1.2, 0.08, 54.1), kerb, LX - 1.8, 0.04, (RZ - 1.5 - 50) / 2, E);
  add(box(1.0, 0.08, 54.1), kerb, LX + 1.7, 0.04, (RZ - 1.5 - 50) / 2, E);
  const dash = new THREE.InstancedMesh(
    box(0.7, 0.01, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf6f3ec }),
    44,
  );
  for (let i = 0; i < 44; i++) {
    tmpM.makeTranslation(-44 + i * 2, 0.012, RZ);
    dash.setMatrixAt(i, tmpM);
  }
  E.add(dash);

  // neighbours: painted concrete blocks, windows drawn once on a canvas and tiled
  const facade = (hex, seed) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#' + hex.toString(16).padStart(6, '0');
    g.fillRect(0, 0, 256, 256);
    let r = seed;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 64,
          y = j * 64,
          lit = rnd() < 0.1;
        g.fillStyle = 'rgba(40,30,20,.10)';
        g.fillRect(x + 9, y + 13, 46, 5);
        // softer than the main block's glass, so it stays the subject
        g.fillStyle = lit ? '#F3D5A6' : rnd() < 0.3 ? '#9AA6B6' : '#85929F';
        g.fillRect(x + 14, y + 19, 36, 27);
        if (!lit && rnd() < 0.4) {
          g.fillStyle = 'rgba(245,236,222,.6)';
          g.fillRect(x + 14, y + 19, 13, 27);
        }
      }
    g.fillStyle = 'rgba(40,30,20,.06)';
    for (let j = 0; j < 4; j++) g.fillRect(0, j * 64 + 58, 256, 6);
    // monsoon weathering: grey streaks running down from each sill
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const sg = g.createLinearGradient(0, j * 64 + 46, 0, j * 64 + 64 + 20 * rnd());
        sg.addColorStop(0, 'rgba(60,55,50,.16)');
        sg.addColorStop(1, 'rgba(60,55,50,0)');
        g.fillStyle = sg;
        g.fillRect(i * 64 + 16 + rnd() * 20, j * 64 + 46, 6 + rnd() * 10, 30);
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const plasterN = opts.mobile ? null : ph('white_stucco', 'nor_gl', 0.55);
  const rise = []; // things that grow out of the ground as the main block assembles
  const neighbour = (x, z, w, d, fl, hex, seed) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    E.add(g);
    rise.push(g);
    const h = fl,
      base = facade(hex, seed);
    const face = (n) => {
      const t = base.clone();
      t.needsUpdate = true;
      t.repeat.set(Math.max(1, Math.round(n / 1.3)) / (4 * n), 1 / 4);
      return new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.95,
        ...(plasterN ? { normalMap: plasterN, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
      });
    };
    const plain = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.95,
      ...(plasterN ? { normalMap: plasterN } : {}),
    });
    const sideM = face(d),
      frontM = face(w);
    const body = new THREE.Mesh(box(w, h, d), [sideM, sideM, plain, plain, frontM, frontM]);
    body.position.y = h / 2;
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    add(box(w + 0.16, 0.1, d + 0.16), plain, 0, h + 0.05, 0, g);
    add(box(w + 0.16, 0.32, 0.06), plain, 0, h + 0.2, d / 2 + 0.05, g);
    add(box(1.1, 0.8, 1.0), plain, -w / 2 + 0.9, h + 0.4, -d / 2 + 0.8, g);
    for (const k of [0, 1])
      add(
        new THREE.CylinderGeometry(0.24, 0.24, 0.5, 18),
        tankMat,
        w / 2 - 0.5 - k * 0.6,
        h + 0.25 + (k ? 0 : 0),
        -d / 2 + 0.6,
        g,
      );
  };
  neighbour(-7.6, -0.4, 4.4, 4.8, 5, 0xebd5c9, 11);
  neighbour(11.0, -7.4, 4.6, 4.6, 6, 0xd7e4d6, 23);
  neighbour(0.6, -7.0, 6.2, 4.2, 9, 0xe9e0d0, 37);
  neighbour(-7.2, -7.4, 5.0, 4.4, 7, 0xdce3e8, 41);
  neighbour(-1.2, -21, 5.0, 4.6, 14, 0xf1e7d7, 53);
  neighbour(-14.2, -2.2, 4.6, 5.0, 3, 0xe4d9ea, 61);
  neighbour(15.5, -13, 4.6, 5.0, 8, 0xebdcc6, 71);
  neighbour(-3.4, -14, 6.0, 5.0, 12, 0xdfe4ec, 83);
  neighbour(9.5, -14.5, 5.0, 5.0, 10, 0xe8e2d6, 97);
  // single-storey shops across the road, shutters half up
  for (const [x, c] of [
    [-10.6, 0xd9c3a8],
    [-6.8, 0xc9d6e0],
    [-14.4, 0xe2c9c0],
  ]) {
    const g = new THREE.Group();
    g.position.set(x, 0, RZ + 3.9);
    E.add(g);
    rise.push(g);
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
    add(box(3.4, 1.5, 2.2), m, 0, 0.75, 0, g);
    add(box(3.0, 0.7, 0.04), metal, 0, 0.95, -1.12, g);
    add(box(3.6, 0.06, 0.7), accent, 0, 1.38, -1.4, g); // awning
  }

  const bark = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 1 });
  // foliage: leaf clusters painted on a canvas, scattered as crossed cards (one instanced draw per tree)
  const leafTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * Math.PI * 2,
        r = Math.sqrt(Math.random()) * 104,
        x = 128 + Math.cos(a) * r,
        y = 128 + Math.sin(a) * r;
      g.save();
      g.translate(x, y);
      g.rotate(Math.random() * Math.PI);
      g.fillStyle = `hsl(${92 + Math.random() * 30},${34 + Math.random() * 18}%,${24 + Math.random() * 22 + (y < 128 ? 8 : 0)}%)`;
      g.beginPath();
      g.ellipse(0, 0, 9 + Math.random() * 7, 3.6 + Math.random() * 2.4, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  const leafDepth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: leafTex,
    alphaTest: 0.5,
  });
  const card = new THREE.PlaneGeometry(0.85, 0.85),
    q = new THREE.Quaternion(),
    eul = new THREE.Euler(),
    sc = new THREE.Vector3(),
    ps = new THREE.Vector3();
  const tree = (x, z, s) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    g.rotation.y = x * 1.7;
    E.add(g);
    rise.push(g);
    add(new THREE.CylinderGeometry(0.05, 0.1, 1.35, 7), bark, 0, 0.67, 0, g);
    for (const [rx, rz] of [
      [0.6, 0.4],
      [-0.5, -0.5],
    ]) {
      const b = add(
        new THREE.CylinderGeometry(0.02, 0.04, 0.7, 5),
        bark,
        rx * 0.35,
        1.3,
        rz * 0.35,
        g,
      );
      b.rotation.set(rz, 0, -rx);
    }
    const n = opts.mobile ? 26 : 44,
      im = new THREE.InstancedMesh(card, leafMat, n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        r = Math.cbrt(Math.random()) * 0.62,
        h = 1.62 + (Math.random() - 0.4) * 0.8;
      ps.set(Math.cos(a) * r, h, Math.sin(a) * r * 0.9);
      eul.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      q.setFromEuler(eul);
      sc.setScalar(0.8 + Math.random() * 0.5);
      tmpM.compose(ps, q, sc);
      im.setMatrixAt(i, tmpM);
    }
    im.castShadow = im.receiveShadow = true;
    im.customDepthMaterial = leafDepth;
    g.add(im);
  };
  [
    [-4.6, 3.6, 1.1],
    [-9.8, 3.4, 1.2],
    [10.2, 3.5, 1.0],
    [-12.5, 8.0, 1.3],
    [-3.6, -3.4, 0.8],
    [4.4, -4.2, 0.85],
    [4.4, -9.5, 1.0],
    [8.0, -3.0, 0.9],
    [-11.4, -5.6, 1.1],
    [12.2, -3.4, 1.15],
  ].forEach(([x, z, s]) => tree(x, z, s));
  const lampHead = new THREE.MeshStandardMaterial({
    color: 0xfff1d6,
    emissive: 0xffc77a,
    emissiveIntensity: 0.6,
  });
  for (const x of [-7.4, 2.6]) {
    add(new THREE.CylinderGeometry(0.035, 0.05, 2.5, 8), metal, x, 1.25, RZ - 1.75, E);
    add(box(0.05, 0.05, 0.6), metal, x, 2.48, RZ - 1.48, E);
    add(box(0.22, 0.06, 0.16), lampHead, x, 2.44, RZ - 1.2, E);
  }

  // traffic: a cycle rickshaw and a CNG auto-rickshaw crossing the frame
  const wheelG = new THREE.TorusGeometry(0.2, 0.025, 6, 18);
  const rick = new THREE.Group();
  E.add(rick);
  const hoodTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const g = c.getContext('2d');
    ['#C2343E', '#F2C230', '#2E7D5B', '#2E5FA8', '#F2EDE2', '#C2343E'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * 11, 128, 11);
    });
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#F2C230' : '#F2EDE2';
      g.beginPath();
      g.arc(8 + i * 14, 32, 4, 0, 7);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })(); // rickshaw art bands
  const hood = new THREE.MeshStandardMaterial({ map: hoodTex, roughness: 0.7 });
  for (const [x, z] of [
    [-0.38, -0.24],
    [-0.38, 0.24],
    [0.5, 0],
  ])
    add(wheelG, metal, x, 0.2, z, rick);
  add(
    box(0.52, 0.08, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xc2343e, roughness: 0.7 }),
    -0.36,
    0.46,
    0,
    rick,
  );
  add(box(0.06, 0.3, 0.52), hood, -0.6, 0.62, 0, rick);
  const dome = add(
    new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    hood,
    -0.42,
    0.78,
    0,
    rick,
  );
  dome.scale.set(1, 0.75, 0.85);
  add(box(0.92, 0.03, 0.03), metal, 0.06, 0.42, 0, rick);
  add(
    new THREE.CapsuleGeometry(0.08, 0.26, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x4e7fb3, roughness: 0.9 }),
    0.26,
    0.86,
    0,
    rick,
  );
  add(
    new THREE.SphereGeometry(0.07, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x9c6e50, roughness: 0.8 }),
    0.26,
    1.1,
    0,
    rick,
  );
  const cng = new THREE.Group();
  E.add(cng);
  const green = new THREE.MeshStandardMaterial({ color: 0x3f8e5b, roughness: 0.6 });
  add(box(1.15, 0.5, 0.74), green, 0, 0.5, 0, cng);
  add(box(1.0, 0.07, 0.78), metal, -0.05, 0.98, 0, cng);
  add(box(0.04, 0.4, 0.66), glass, 0.56, 0.78, 0, cng);
  for (const [x, z] of [
    [-0.36, -0.38],
    [-0.36, 0.38],
    [0.48, 0],
  ]) {
    const t = add(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14), metal, x, 0.17, z, cng);
    t.rotation.x = Math.PI / 2;
  }
  rick.rotation.y = Math.PI; // rickshaw rides the far lane, the other way

  batchArchitecture(root, new Set(Object.values(vacant)));
  B.position.y = 0;
  const target = new THREE.Vector3(0, 5.2, 0);
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const stage = canvas.parentElement;
  const follow = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const reset = () => {
    pointer.tx = pointer.ty = 0;
  };
  stage.addEventListener('pointermove', follow);
  stage.addEventListener('pointerleave', reset);
  let w = 0,
    h = 0,
    composer = null;
  const resize = () => {
    if (disposed || !canvas.clientWidth || !canvas.clientHeight) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    composer && composer.setSize(w, h);
  };
  // desktop: ground-truth ambient occlusion darkens corners, under sunshades and where things meet the ground
  const QA = new URLSearchParams(location.search); // QA switches: ?ao=0, ?env=0
  window.__b3d = { scene, renderer };
  if (!opts.mobile && QA.get('ao') !== '0')
    Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/GTAOPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ])
      .then(([{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }]) => {
        if (disposed) return;
        const c = new EffectComposer(renderer);
        c.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        c.addPass(new RenderPass(scene, camera));
        const ao = new GTAOPass(scene, camera, w, h);
        ao.blendIntensity = 0.9;
        ao.updateGtaoMaterial({
          radius: 0.45,
          distanceExponent: 1.4,
          thickness: 1.2,
          scale: 1,
          samples: 6,
        });
        ao.updatePdMaterial({
          lumaPhi: 10,
          depthPhi: 2,
          normalPhi: 3,
          radius: 6,
          rings: 2,
          samples: 6,
        });
        c.addPass(ao);
        c.addPass(new OutputPass());
        composer = c;
        resize();
      })
      .catch(() => {
        /* Render directly on unsupported devices. */
      });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const focus = vacant['F-3-0'];
  const v = new THREE.Vector3();
  const project = (obj) => {
    obj.getWorldPosition(v);
    v.project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, front: v.z < 1 };
  };
  const roofAnchor = new THREE.Object3D();
  roofAnchor.position.set(W / 2, yr + 0.4, D / 2);
  RG.add(roofAnchor);
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const tmp = new THREE.Vector3(),
    base = new THREE.Vector3();
  const fogTo = new THREE.Color(0xedf2f9);
  let tick = 0,
    last = performance.now(),
    t0 = 0;

  const disposePasses = () => {
    if (!composer) return;
    for (const pass of composer.passes) pass.dispose?.();
    composer.dispose();
    composer = null;
  };
  const movingWindows = Object.values(vacant);
  const tintLayers = Array.from(document.querySelectorAll('.tints i'));
  let previousAngle = NaN,
    previousBuild = NaN,
    previousOpen = NaN,
    previousSpread = NaN;
  renderer.shadowMap.autoUpdate = false;
  let running = false,
    raf = 0;
  const frame = () => {
    raf = running ? requestAnimationFrame(frame) : 0;
    if (disposed || document.hidden || !w || !h) return;
    const now = performance.now();
    const interval = now - last;
    const dt = Math.min(0.06, interval / 1000);
    const weight = 1 - Math.exp(-5.2 * dt);
    pointer.x += (pointer.tx - pointer.x) * weight;
    pointer.y += (pointer.ty - pointer.y) * weight;
    const dive = ease(S.dive || 0),
      build = S.build ?? 1,
      ex = ease(S.explode || 0);
    root.rotation.y = S.rot + pointer.x * 0.14 * (1 - dive);

    last = now;
    t0 += dt;
    if (build < 1 || frame.prevBuild !== 1)
      rise.forEach((g, i) => {
        g.scale.y =
          (g.userData.s ??= g.scale.x) * Math.max(0.001, ease(build * 1.6 - 0.15 - (i % 6) * 0.06));
      });
    frame.prevBuild = build;
    cng.position.set(((t0 * 1.7 + 6) % 36) - 18, 0, RZ - 0.7);
    rick.position.set(18 - ((t0 * 0.65) % 36), 0, RZ + 0.75);
    if ((tick++ & 15) === 0) {
      const on = tintLayers.findLast((el) => el.classList.contains('on'));
      if (on) fogTo.setStyle(getComputedStyle(on).backgroundColor);
    }
    scene.fog.color.lerp(fogTo, 0.08);
    // floors drop into place from a loose stack, then split apart again in the last step
    floors.forEach((g, f) => {
      const p = ease(build * (N + 2) - f);
      g.position.y = (1 - p) * (2.6 + f * 0.7) + ex * f * 0.62;
    });
    floors[FF].position.z = ex * 1.15;
    hinge.rotation.y = -ease(S.open || 0) * 1.78;
    roomLight.intensity = ease(S.open || 0) * 1.48;
    lamp.intensity = ease(S.open || 0) * 0.115;
    const vfov = THREE.MathUtils.degToRad(camera.fov),
      tv = Math.tan(vfov / 2);
    const fitH = (6.4 + ex * 2.2) / tv;
    const fitW = 4.6 / (tv * camera.aspect);
    const Rb = Math.max(fitH, fitW) * S.zoom * (opts.mobile ? 1.1 : 1);
    const Rd = Math.max(1.31 / tv, 1.18 / (tv * camera.aspect));
    const R = Rb * Math.pow(Rd / Rb, dive);
    // phone: the narrow frame puts the camera much further back, so the fog follows it; otherwise the
    // main block itself would sit deep in the haze. The falloff is shorter than on desktop, so the
    // neighbours a few metres behind already fade toward the page tint and the block stays the subject.
    if (!opts.mobile) {
      scene.fog.near = R + 1;
      scene.fog.far = R + 22;
    } else {
      scene.fog.near = R + 1;
      scene.fog.far = R + 12;
    }
    base.set(0, 5.0 + S.lift + ex * 1.8, 0);
    roomAnchor.getWorldPosition(tmp);
    target.lerpVectors(base, tmp, dive);
    const a = 0.62,
      el = lerp(0.2 + pointer.y * 0.03, 0.08, dive);
    camera.position.set(
      target.x + Math.sin(a) * R * Math.cos(el),
      target.y + Math.sin(el) * R,
      target.z + Math.cos(a) * R * Math.cos(el),
    );
    camera.lookAt(target);
    // phone: the text panel sits at the bottom, so the model is framed in the space above it
    const sx = -(S.shift || 0) * w * (0.2 + 0.024 * dive),
      sy = opts.mobile ? h * 0.09 : 0;
    if (sx || sy) camera.setViewOffset(w, h, sx, sy, w, h);
    else camera.clearViewOffset();
    for (const k in vacant) {
      const m = vacant[k].material;
      const boost = vacant[k] === focus ? 1 + S.focus * 0.8 : 1 - S.focus * 0.45;
      m.emissive.copy(warm).multiplyScalar(S.glow * 1.5 * boost);
    }
    // The sun is fixed. Reuse the shadow atlas between geometry changes instead
    // of rendering the whole street twice on every frame of a stationary camera.
    if (
      Math.abs(root.rotation.y - previousAngle) > 0.002 ||
      build !== previousBuild ||
      S.open !== previousOpen ||
      ex !== previousSpread ||
      tick % 5 === 0
    ) {
      renderer.shadowMap.needsUpdate = true;
      previousAngle = root.rotation.y;
      previousBuild = build;
      previousOpen = S.open;
      previousSpread = ex;
    }
    composer ? composer.render() : renderer.render(scene, camera);
    // safety net for weaker GPUs: if the AO pass keeps frames slow (median over 40 visible frames > 22 ms), drop it
    if (composer && !frame.done && !document.hidden) {
      (frame.ft ??= []).push(dt * 1000);
      if (frame.ft.length === 40) {
        const m = frame.ft.sort((x, y) => x - y)[20];
        if (m > 22) {
          disposePasses();
        }
        frame.ft = null;
        frame.done = true;
      }
    }
    opts.onFrame &&
      opts.onFrame({
        focus: project(focus),
        room: project(roomAnchor),
        cost: project(costAnchor),
        roof: project(roofAnchor),
        vacant: movingWindows.map(project),
      });
  };
  const setRunning = (on) => {
    if (on === running) return;
    running = on;
    if (on && !raf) frame();
  };
  const visibility = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), {
    rootMargin: '100px',
  });
  visibility.observe(canvas);
  frame();
  // dispose: stop drawing for good and free the GPU context, so a remount never shares the canvas with a stale scene
  const dispose = () => {
    disposed = true;
    visibility.disconnect();
    observer.disconnect();
    stage.removeEventListener('pointermove', follow);
    stage.removeEventListener('pointerleave', reset);
    setRunning(false);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    disposePasses();
    const resources = new Set(scans.values());
    scene.traverse((object) => {
      if (!object.isMesh) return;
      resources.add(object.geometry);
      if (object.isInstancedMesh) resources.add(object);
      for (const material of [object.material, object.customDepthMaterial].flat().filter(Boolean)) {
        resources.add(material);
        if (material.map) resources.add(material.map);
        if (material.normalMap) resources.add(material.normalMap);
      }
    });
    resources.forEach((item) => item.dispose());
    sun.shadow.dispose();
    environment?.dispose();
    pmrem.dispose();
    if (window.__b3d?.renderer === renderer) delete window.__b3d;
    renderer.dispose();
  };
  return { setRunning, dispose };
}
