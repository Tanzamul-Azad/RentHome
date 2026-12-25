import * as THREE from 'three';

/**
 * Two changes to how every material in the scene ends. They sit in three's shared shader pieces,
 * so the phone picture and the desktop picture match. Import this before any material compiles.
 */

// Distance thins the street out to nothing instead of turning it one flat fog colour. It melts
// into the sky that the page draws behind the canvas.
THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  gl_FragColor *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
#endif`;

// The film curve, with a little more contrast and warmth in the light parts.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  /* glsl */ `
vec3 CustomToneMapping(vec3 color) {
  vec3 shown = pow(clamp(AgXToneMapping(color), 0.0, 1.0), vec3(1.0 / 2.2));
  shown = mix(shown, shown * shown * (3.0 - 2.0 * shown), 0.55);
  float grey = dot(shown, vec3(0.2126, 0.7152, 0.0722));
  shown = mix(vec3(grey), shown, 1.12);
  shown += vec3(0.012, 0.002, -0.014) * smoothstep(0.35, 0.9, grey);
  return pow(clamp(shown, 0.0, 1.0), vec3(2.2));
}`,
);
