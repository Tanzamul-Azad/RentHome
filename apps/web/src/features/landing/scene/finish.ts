import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';

/** Ambient occlusion for solid parts. Leaf cards would each cast the shade of a whole square. */
class SolidOcclusion extends GTAOPass {
  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    private readonly foliage: THREE.Object3D[],
  ) {
    super(scene, camera);
  }

  override render(...frame: Parameters<GTAOPass['render']>) {
    for (const leaf of this.foliage) leaf.visible = false;
    super.render(...frame);
    for (const leaf of this.foliage) leaf.visible = true;
  }
}

/**
 * Develops the picture: the film curve and the screen's colour space.
 * The scene fades to nothing in the distance, so colour is worked out before it is thinned
 * again. The page's sky then shows through without a seam.
 */
class Develop extends Pass {
  readonly material = new THREE.RawShaderMaterial({
    uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 } },
    vertexShader: /* glsl */ `
      precision highp float;
      uniform mat4 modelViewMatrix;
      uniform mat4 projectionMatrix;
      attribute vec3 position;
      attribute vec2 uv;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      void main() {
        vec4 scene = texture2D(tDiffuse, vUv);
        float cover = clamp(scene.a, 0.0, 1.0);
        vec3 color = CustomToneMapping(scene.rgb / max(cover, 0.0001));
        gl_FragColor = vec4(sRGBTransferOETF(vec4(color, 1.0)).rgb * cover, cover);
      }`,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  private readonly quad = new FullScreenQuad(this.material);
  override needsSwap = false;

  override render(
    renderer: THREE.WebGLRenderer,
    _write: THREE.WebGLRenderTarget,
    read: THREE.WebGLRenderTarget,
  ) {
    this.material.uniforms.tDiffuse!.value = read.texture;
    this.material.uniforms.toneMappingExposure!.value = renderer.toneMappingExposure;
    renderer.setRenderTarget(null);
    this.quad.render(renderer);
  }

  override dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}

/** The desktop finish: smooth edges, contact shade and the developed picture. */
export function createFinish(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
) {
  const ratio = renderer.getPixelRatio();
  // The buffer needs samples of its own: the canvas setting does not reach it.
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: ratio > 1.25 ? 2 : 4,
  });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(ratio);
  const foliage: THREE.Object3D[] = [];
  scene.traverse((node) => {
    if (node.userData.foliage) foliage.push(node);
  });
  const shade = new SolidOcclusion(scene, camera, foliage);
  shade.blendIntensity = 0.95;
  shade.updateGtaoMaterial({
    radius: 0.42,
    distanceExponent: 1.4,
    thickness: 1.2,
    scale: 1.15,
    samples: 8,
  });
  shade.updatePdMaterial({
    lumaPhi: 10,
    depthPhi: 2,
    normalPhi: 3,
    radius: 6,
    rings: 2,
    samples: 8,
  });
  const develop = new Develop();
  const passes = [new RenderPass(scene, camera), shade, develop];
  for (const pass of passes) composer.addPass(pass);

  /** Compiles the finish's own shaders in the background. Drawn first, they would stop the page. */
  const compile = async () => {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    const flat = new THREE.OrthographicCamera();
    const waits: Promise<unknown>[] = [];
    shade.copyMaterial.blending = THREE.NoBlending; // As the pass sets it later on.
    renderer.setRenderTarget(target);
    const { gtaoMaterial, pdMaterial, copyMaterial, blendMaterial, normalMaterial } = shade;
    for (const material of [gtaoMaterial, pdMaterial, copyMaterial, blendMaterial]) {
      sheet.material = material;
      waits.push(renderer.compileAsync(sheet, flat));
    }
    renderer.setRenderTarget(null);
    sheet.material = develop.material;
    waits.push(renderer.compileAsync(sheet, flat));
    await Promise.all(waits);
    sheet.geometry.dispose();

    // The outlines pass draws every mesh with one material, which needs a shader per kind of mesh.
    const kinds = new Map<string, THREE.Mesh>();
    scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const instanced = node instanceof THREE.InstancedMesh ? !!node.instanceColor : '';
      kinds.set([instanced, ...Object.keys(node.geometry.attributes).sort()].join(), node);
    });
    for (const mesh of kinds.values()) {
      const own = mesh.material;
      mesh.material = normalMaterial;
      renderer.setRenderTarget(target);
      const compiled = renderer.compileAsync(mesh, camera, scene);
      renderer.setRenderTarget(null);
      mesh.material = own;
      await compiled;
    }
  };
  return {
    target,
    compile,
    render: () => composer.render(),
    resize: (width: number, height: number, pixelRatio: number) => {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    },
    dispose: () => {
      for (const pass of passes) pass.dispose();
      composer.dispose();
    },
  };
}
export type Finish = ReturnType<typeof createFinish>;
