/**
 * Whether a graphics card draws the page. Without one the processor does it, and a single picture of
 * the 3D street holds the page for seconds. Browsers do not always admit it when asked to refuse, so
 * the name of the renderer is read too.
 */
export function hasGraphicsCard() {
  const gl = document
    .createElement('canvas')
    .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const named = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = String(gl.getParameter(named?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}
