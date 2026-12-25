import * as THREE from 'three';
import { seeded } from './story';

/** Textures drawn in the browser. They need no download, so the scene is complete offline. */
function draw(
  width: number,
  height: number,
  paint: (g: CanvasRenderingContext2D) => void,
  tile = true,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('This browser cannot draw textures.');
  paint(g);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (tile) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Cloth and wood grain, and the stand-in for a photo scan that did not arrive. */
export function plainSurface(kind: string) {
  const size = 256;
  const noise = seeded(174);
  const [wood, road, cloth] = [kind === 'wood', kind === 'asphalt_04', kind === 'cloth'];
  const levels: Record<string, number> = {
    asphalt_04: 99,
    wood: 230,
    cloth: 230,
    concrete_pavement: 167,
    plastered_wall: 182,
  };
  const grey = levels[kind] ?? 216;
  return draw(size, size, (g) => {
    const pixels = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const grain = wood ? (noise() - 0.5) * 19 : 0;
      for (let x = 0; x < size; x++) {
        const knot = wood
          ? 7 * Math.sin(y * 0.68 + 1.6 * Math.sin(x * 0.049) + 0.4 * Math.cos(y * 0.245))
          : 0;
        const weave = cloth ? ((x % 2) + (y % 2)) * 6 - 7 : 0;
        const value = grey + grain + knot + weave + (noise() - 0.5) * (road ? 58 : 21);
        const at = (size * y + x) * 4;
        pixels.data[at] = pixels.data[at + 1] = pixels.data[at + 2] = value;
        pixels.data[at + 3] = 255;
      }
    }
    g.putImageData(pixels, 0, 0);
  });
}

/** Exposed brick, laid in running bond. `relief` draws the same courses as a height map. */
export function brick(relief = false) {
  const random = seeded(29);
  const [rows, columns, size] = [10, 5, 512];
  const [w, h] = [size / columns, size / rows];
  return draw(size, size, (g) => {
    g.fillStyle = relief ? '#3a3a3a' : '#b9aa9a';
    g.fillRect(0, 0, size, size);
    for (let row = 0; row < rows; row++)
      for (let column = -1; column <= columns; column++) {
        const tone = random();
        g.fillStyle = relief
          ? `hsl(0 0% ${72 + tone * 20}%)`
          : `hsl(${11 + tone * 8} ${27 + tone * 9}% ${37 + tone * 12}%)`;
        g.fillRect(column * w + (row % 2) * (w / 2) + 3, row * h + 3, w - 6, h - 6);
      }
  });
}

/** Glazed floor tiles with a thin joint and a little marbling. */
export function floorTiles() {
  const random = seeded(61);
  const [count, size] = [4, 512];
  const cell = size / count;
  return draw(size, size, (g) => {
    g.fillStyle = '#b8a996';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < count * count; i++) {
      const [x, y] = [(i % count) * cell, Math.floor(i / count) * cell];
      g.fillStyle = `hsl(34 ${30 + random() * 8}% ${80 + random() * 5}%)`;
      g.fillRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
      g.strokeStyle = 'rgb(150 126 100 / 0.16)';
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(x + random() * cell, y + 2);
        g.quadraticCurveTo(x + random() * cell, y + cell / 2, x + random() * cell, y + cell - 2);
        g.stroke();
      }
    }
  });
}

export const PANE_CELLS = 8;
/** Eight rooms seen through a window: the first is empty, the others have curtains of their own. */
export function windowRooms() {
  const curtains = ['#d8cbb4', '#8d4650', '#b9c4bd', '#6d8494', '#cdb07d', '#a3a08c', '#c9bfc9'];
  const [w, h] = [256, 192];
  return draw(
    w * 4,
    h * 2,
    (g) => {
      for (let cell = 0; cell < PANE_CELLS; cell++) {
        const [x, y] = [(cell % 4) * w, Math.floor(cell / 4) * h];
        const random = seeded(cell * 97 + 13);
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        const depth = g.createLinearGradient(x, y, x + 30, y + h);
        depth.addColorStop(0, cell ? '#53616e' : '#c9bba6');
        depth.addColorStop(0.5, cell ? '#38434f' : '#ab9b86');
        depth.addColorStop(1, cell ? '#222a34' : '#7d705f');
        g.fillStyle = depth;
        g.fillRect(x, y, w, h);
        if (!cell) {
          // An empty room: the back wall, its corner and a bare bulb.
          g.fillStyle = 'rgb(255 244 224 / 0.35)';
          g.fillRect(x + 70, y, w - 70, h - 46);
          g.fillStyle = 'rgb(70 52 38 / 0.35)';
          g.fillRect(x, y + h - 46, w, 46);
          g.fillStyle = '#fff4d8';
          g.beginPath();
          g.arc(x + 158, y + 34, 8, 0, Math.PI * 2);
          g.fill();
        }
        const color = curtains[cell - 1];
        if (color)
          for (const side of [0, 1]) {
            const drawn = w * (0.14 + random() * 0.32);
            const from = side ? x + w - drawn : x;
            g.fillStyle = color;
            g.fillRect(from, y, drawn, h);
            for (let fold = 0; fold < drawn; fold += 15) {
              const shade = g.createLinearGradient(from + fold, 0, from + fold + 15, 0);
              shade.addColorStop(0, 'rgb(20 22 30 / 0.34)');
              shade.addColorStop(0.5, 'rgb(255 255 255 / 0.12)');
              shade.addColorStop(1, 'rgb(20 22 30 / 0.3)');
              g.fillStyle = shade;
              g.fillRect(from + fold, y, 15, h);
            }
          }
        g.restore();
      }
    },
    false,
  );
}

/** Rain marks that run down from sills and slab edges after a few monsoons. */
export function rainMarks() {
  const random = seeded(83);
  return draw(
    128,
    256,
    (g) => {
      for (let i = 0; i < 26; i++) {
        const [x, length] = [random() * 122, 70 + random() * 180];
        const fade = g.createLinearGradient(0, 0, 0, length);
        fade.addColorStop(0, `rgb(74 66 58 / ${0.1 + random() * 0.3})`);
        fade.addColorStop(1, 'rgb(74 66 58 / 0)');
        g.fillStyle = fade;
        g.fillRect(x, 0, 2 + random() * 7, length);
      }
    },
    false,
  );
}

/** A neighbour's wall: four floors of four windows, tiled over the block. */
export function facade(color: number, seed: number) {
  const random = seeded(seed);
  const cell = 128;
  return draw(cell * 4, cell * 4, (g) => {
    g.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    g.fillRect(0, 0, cell * 4, cell * 4);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [(i % 4) * cell, Math.floor(i / 4) * cell];
      const glass = g.createLinearGradient(0, y + 38, 0, y + 92);
      glass.addColorStop(0, '#8b99a7');
      glass.addColorStop(1, '#5d6b79');
      g.fillStyle = 'rgb(255 255 255 / 0.5)';
      g.fillRect(x + 25, y + 35, 78, 60);
      g.fillStyle = glass;
      g.fillRect(x + 29, y + 39, 70, 52);
      if (random() < 0.55) {
        g.fillStyle = `hsl(${20 + random() * 30} 24% ${62 + random() * 22}% / 0.8)`;
        g.fillRect(x + 29, y + 39, 14 + random() * 26, 52);
      }
      g.fillStyle = 'rgb(236 238 240 / 0.85)';
      g.fillRect(x + 62, y + 39, 4, 52);
      g.fillStyle = 'rgb(38 44 52 / 0.45)';
      for (let bar = 0; bar < 7; bar++) g.fillRect(x + 33 + bar * 10, y + 39, 1.5, 52);
      for (let bar = 0; bar < 3; bar++) g.fillRect(x + 29, y + 50 + bar * 14, 70, 1.5);
      const stain = g.createLinearGradient(0, y + 95, 0, y + 95 + 50);
      stain.addColorStop(0, 'rgb(70 62 54 / 0.2)');
      stain.addColorStop(1, 'rgb(70 62 54 / 0)');
      g.fillStyle = stain;
      g.fillRect(x + 28 + random() * 30, y + 95, 10 + random() * 26, 50);
    }
  });
}

/** One spray of leaves. Crowns are built from many of these. */
export function leaves() {
  const random = seeded(7);
  return draw(
    256,
    256,
    (g) => {
      for (let i = 0; i < 64; i++) {
        const [angle, reach] = [random() * Math.PI * 2, Math.sqrt(random()) * 96];
        const [x, y] = [128 + Math.cos(angle) * reach, 128 + Math.sin(angle) * reach];
        g.save();
        g.translate(x, y);
        g.rotate(angle + (random() - 0.5) * 1.4);
        const [length, half] = [22 + random() * 10, 8 + random() * 3.5];
        g.fillStyle = `hsl(${84 + random() * 26} ${24 + random() * 14}% ${26 + random() * 16}%)`;
        g.beginPath();
        g.moveTo(-length, 0);
        g.quadraticCurveTo(0, -half * 2, length, 0);
        g.quadraticCurveTo(0, half * 2, -length, 0);
        g.fill();
        g.restore();
      }
    },
    false,
  );
}

/** The painted bands on a rickshaw's hood. */
export function rickshawArt() {
  const bands = ['#b8323c', '#e0b13a', '#2c7458', '#2c5892', '#efe8da', '#b8323c'];
  return draw(128, 64, (g) => {
    bands.forEach((band, i) => {
      g.fillStyle = band;
      g.fillRect(0, i * 11, 128, 11);
    });
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#e0b13a' : '#efe8da';
      g.beginPath();
      g.arc(8 + i * 14, 32, 4, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** The hand-painted board that hangs on the gate of a building with a free flat. */
export function toLetBoard() {
  return draw(
    256,
    160,
    (g) => {
      g.fillStyle = '#f7f3ea';
      g.fillRect(0, 0, 256, 160);
      g.strokeStyle = '#7a1a2c';
      g.lineWidth = 8;
      g.strokeRect(10, 10, 236, 140);
      g.fillStyle = '#7a1a2c';
      g.font = `600 64px ${getComputedStyle(document.body).fontFamily}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('TO-LET', 128, 84, 206);
    },
    false,
  );
}

/** A wall calendar with a river picture, as in most rooms here. */
export function wallCalendar() {
  return draw(
    128,
    192,
    (g) => {
      g.fillStyle = '#fbf8f1';
      g.fillRect(0, 0, 128, 192);
      const river = g.createLinearGradient(0, 0, 0, 92);
      river.addColorStop(0, '#f0c08a');
      river.addColorStop(0.55, '#d98d6d');
      river.addColorStop(0.56, '#5f8791');
      river.addColorStop(1, '#3f646f');
      g.fillStyle = river;
      g.fillRect(6, 6, 116, 88);
      g.fillStyle = '#7a1a2c';
      g.fillRect(6, 100, 116, 10);
      for (let i = 0; i < 35; i++) {
        g.fillStyle = i % 7 === 5 ? '#7a1a2c' : '#4b5563';
        g.fillRect(12 + (i % 7) * 16, 120 + Math.floor(i / 7) * 13, 7, 5);
      }
    },
    false,
  );
}

/** The soft contact shadow that travels with a vehicle. */
export function contactShadow() {
  return draw(
    128,
    128,
    (g) => {
      const soft = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      soft.addColorStop(0, 'rgb(22 24 34 / 0.62)');
      soft.addColorStop(0.55, 'rgb(22 24 34 / 0.34)');
      soft.addColorStop(1, 'rgb(22 24 34 / 0)');
      g.fillStyle = soft;
      g.fillRect(0, 0, 128, 128);
    },
    false,
  );
}
