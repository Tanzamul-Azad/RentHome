import * as THREE from 'three';
import { lerp } from './story';

const day = {
  sun: new THREE.Color(0xfff3e2),
  sky: new THREE.Color(0xdde9fa),
  bounce: new THREE.Color(0xdcdfe6),
  at: new THREE.Vector3(11, 15, 9),
};
const dusk = {
  sun: new THREE.Color(0xffb088),
  sky: new THREE.Color(0xb4b6de),
  bounce: new THREE.Color(0x9a94a8),
  at: new THREE.Vector3(15, 7, 8),
};

/** Sun, sky light and street lamps. The afternoon turns to dusk as free flats light up. */
export function createDaylight(scene: THREE.Scene, light: boolean) {
  const sun = new THREE.DirectionalLight();
  const sky = new THREE.HemisphereLight();
  const back = new THREE.DirectionalLight(0xcfdcf2, 0.7);
  back.position.set(-10, 7, -9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light ? 1024 : 4096);
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 15,
    bottom: -13,
    near: 1,
    far: 60,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = light ? 0.03 : 0.012;
  sun.shadow.radius = light ? 2 : 3;
  scene.add(sun, sky, back);

  let current = -1;
  return {
    sun,
    /** Sets the time of day, 0 for the afternoon and 1 for dusk. Says whether shadows moved. */
    set: (time: number, lamps: THREE.MeshStandardMaterial) => {
      if (Math.abs(time - current) < 0.002) return false;
      current = time;
      sun.color.lerpColors(day.sun, dusk.sun, time);
      sun.intensity = lerp(4.8, 3.2, time);
      sun.position.lerpVectors(day.at, dusk.at, time);
      sky.color.lerpColors(day.sky, dusk.sky, time);
      sky.groundColor.lerpColors(day.bounce, dusk.bounce, time);
      sky.intensity = lerp(0.75, 0.6, time);
      back.intensity = lerp(0.4, 0.7, time);
      scene.environmentIntensity = lerp(0.42, 0.26, time);
      lamps.emissiveIntensity = lerp(0, 2.6, time);
      return true;
    },
  };
}
