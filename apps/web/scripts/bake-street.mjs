// Makes the 3D street's picture files from Poly Haven's CC0 scans: node scripts/bake-street.mjs
// The scans shrink to 512 px. The sky becomes ready-made reflections (three's PMREM levels),
// so the browser does not have to work them out. Run it again after a major update of three.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const HAVEN = 'https://dl.polyhaven.org/file/ph-assets/';
const OUT = new URL('../public/landing/street/', import.meta.url);
const THREE_ROOT = new URL('../node_modules/three/', import.meta.url);
const SCANS = ['white_stucco', 'plastered_wall', 'concrete_pavement', 'asphalt_04'];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.route('http://bake.localhost/**', async (route) => {
  const path = new URL(route.request().url()).pathname.slice(1);
  if (path)
    return route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(new URL(path, THREE_ROOT)),
    });
  const imports = { three: '/build/three.module.js', 'three/addons/': '/examples/jsm/' };
  return route.fulfill({
    contentType: 'text/html',
    body: `<script type="importmap">${JSON.stringify({ imports })}</script>`,
  });
});
await page.goto('http://bake.localhost/');

const save = async (name, data) => {
  const bytes = Buffer.from(data, 'base64');
  await writeFile(new URL(name, OUT), bytes);
  console.log(name, Math.round(bytes.length / 1024), 'KB');
};

for (const id of SCANS)
  for (const kind of ['diff', 'nor_gl']) {
    const data = await page.evaluate(
      async ({ url, quality }) => {
        const image = await createImageBitmap(await (await fetch(url)).blob(), {
          resizeWidth: 512,
          resizeHeight: 512,
          resizeQuality: 'high',
          colorSpaceConversion: 'none',
        });
        const canvas = new OffscreenCanvas(512, 512);
        canvas.getContext('2d').drawImage(image, 0, 0);
        const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
        return btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())));
      },
      {
        url: `${HAVEN}Textures/jpg/1k/${id}/${id}_${kind}_1k.jpg`,
        quality: kind === 'diff' ? 0.82 : 0.86,
      },
    );
    await save(`${id}-${kind === 'diff' ? 'colour' : 'relief'}.webp`, data);
  }

const sky = await page.evaluate(async (url) => {
  const THREE = await import('three');
  const { HDRLoader } = await import('three/addons/loaders/HDRLoader.js');
  const { FullScreenQuad } = await import('three/addons/postprocessing/Pass.js');
  const hdr = await new HDRLoader().loadAsync(url);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const renderer = new THREE.WebGLRenderer();
  const { texture } = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr);
  const sizes = texture.mipmaps.map((level) => level.width);
  const width = sizes[0] * 6;
  const height = sizes.reduce((sum, size) => sum + size, 0);
  // One row per level, one square per face. A loaded cube is mirrored left to right in three.
  const sheet = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { sky: { value: texture }, size: { value: 0 }, top: { value: 0 }, lod: { value: 0 } },
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position, 1.0); }',
    fragmentShader: `
      precision highp float;
      precision highp samplerCube;
      uniform samplerCube sky;
      uniform float size, top, lod;
      out vec4 color;
      void main() {
        vec2 at = gl_FragCoord.xy - vec2(0.0, top);
        int face = int(at.x / size);
        vec2 p = vec2(mod(at.x, size), at.y) / size * 2.0 - 1.0;
        vec3 way = face == 0 ? vec3(1.0, -p.y, -p.x)
          : face == 1 ? vec3(-1.0, -p.y, p.x)
          : face == 2 ? vec3(p.x, 1.0, p.y)
          : face == 3 ? vec3(p.x, -1.0, -p.y)
          : face == 4 ? vec3(p.x, -p.y, 1.0)
          : vec3(-p.x, -p.y, -1.0);
        color = textureLod(sky, way * vec3(-1.0, 1.0, 1.0), lod);
      }`,
  });
  const quad = new FullScreenQuad(material);
  renderer.autoClear = false;
  let top = 0;
  sizes.forEach((size, lod) => {
    sheet.viewport.set(0, top, size * 6, size);
    Object.assign(material.uniforms.size, { value: size });
    Object.assign(material.uniforms.top, { value: top });
    Object.assign(material.uniforms.lod, { value: lod });
    renderer.setRenderTarget(sheet);
    quad.render(renderer);
    top += size;
  });
  const half = new Uint16Array(width * height * 4);
  renderer.readRenderTargetPixels(sheet, 0, 0, width, height, half);
  // Bright and dark share 8 bits on a logarithmic scale. scene/pictures.ts reads it back.
  const pixels = new ImageData(width, height);
  let most = 0;
  for (let i = 0; i < half.length; i++) {
    const value = THREE.DataUtils.fromHalfFloat(half[i]);
    if (i % 4 < 3) most = Math.max(most, value);
    pixels.data[i] = i % 4 === 3 ? 255 : Math.round((255 * Math.log2(1 + 16 * value)) / 10);
  }
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d').putImageData(pixels, 0, 0);
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 1 });
  let text = '';
  for (const byte of new Uint8Array(await blob.arrayBuffer())) text += String.fromCharCode(byte);
  return { data: btoa(text), sizes, most };
}, `${HAVEN}HDRIs/hdr/1k/qwantani_noon_puresky_1k.hdr`);
console.log('sky faces', sky.sizes.join(' '), 'brightest', sky.most.toFixed(1));
await save('sky.webp', sky.data);
await browser.close();
