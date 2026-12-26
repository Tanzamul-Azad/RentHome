import { useEffect, useRef, useState } from 'react';

/**
 * A hero clip carries a second picture: a strip under the city that says, frame by frame, which
 * rows of buildings stand in front of the motto (white) and which behind it (black). The page
 * shows the city itself in the video element; `drawFront` paints only the front buildings on a
 * canvas above the motto, so the real, moving city covers its feet.
 */
const vertex = `
attribute vec2 corner;
varying vec2 at;
void main() {
  at = vec2(corner.x + 1.0, 1.0 - corner.y) * 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/** The city's share of the clip's height. The strip covers its rows from 0.50 to 0.74. */
const CITY = 0.80597;
const fragment = `
precision highp float;
uniform sampler2D clip;
uniform float line;
varying vec2 at;
const float city = ${CITY};
void main() {
  float row = mix(0.50, 1.0, at.y);
  vec3 colour = texture2D(clip, vec2(at.x, min(row * city, city - line))).rgb;
  float strip = city + (row - 0.50) / 0.24 * (1.0 - city);
  float front = row > 0.735 ? 1.0
    : smoothstep(0.14, 0.86, texture2D(clip, vec2(at.x, max(strip, city + line))).r);
  gl_FragColor = vec4(colour * front, front);
}`;

/** Paints every new frame of the clip until stopped. Null when the browser cannot. */
function drawFront(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  if (!('requestVideoFrameCallback' in video)) return null;
  const gl = canvas.getContext('webgl', { antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ] as const) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }

  const draw = () => {
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = Math.round(video.videoHeight * CITY * 0.5);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(program, 'line'), 1 / video.videoHeight);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  let frame = 0;
  const follow = () => {
    draw();
    frame = video.requestVideoFrameCallback(follow);
  };
  frame = video.requestVideoFrameCallback(follow);
  return { draw, stop: () => video.cancelVideoFrameCallback(frame) };
}

/**
 * One scene's clip: its video, the canvas for its front buildings, and whether it can play to its
 * end yet. Fetched once `wanted`.
 */
export function useClip(scene: string, wanted: boolean) {
  const video = useRef<HTMLVideoElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const [moves, setMoves] = useState(false);
  useEffect(() => {
    const film = video.current;
    if (!wanted || !film || !front.current) return;
    const buildings = drawFront(film, front.current);
    if (!buildings) return;
    const portrait = matchMedia('(max-aspect-ratio: 1/1)');
    const ready = () => {
      buildings.draw();
      setMoves(true);
    };
    // Match the <picture> fallback again after a phone rotates or a window is resized.
    const load = () => {
      setMoves(false);
      film.addEventListener('canplaythrough', ready, { once: true });
      film.src = `/landing/hero/${scene}-${portrait.matches ? 'tall' : 'wide'}.mp4`;
    };
    load();
    portrait.addEventListener('change', load);
    return () => {
      portrait.removeEventListener('change', load);
      buildings.stop();
      film.removeEventListener('canplaythrough', ready);
      film.removeAttribute('src');
      setMoves(false);
    };
  }, [scene, wanted]);
  return [video, front, moves] as const;
}
