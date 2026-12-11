// Layout audit used during prototype QA: overflow, overlaps, tiny text, type scale.
window.RAH_AUDIT = function () {
  const W = innerWidth, out = { vw: W, docW: document.documentElement.scrollWidth, overflowX: [], overlaps: [], tiny: [], scale: {} };
  const skip = el => el.closest('.rail,.hl-fig,.cursor,.marquee,.deck,[aria-hidden=true]');
  const texts = [...document.querySelectorAll('h1,h2,h3,p,li,label,summary,a,button,.ev,.fresh,.price,.loc,.t,.s,.n,.bignum')].filter(e => !skip(e) && e.offsetParent !== null);
  texts.forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1)) out.overflowX.push((e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 30) + ' L' + Math.round(r.left) + ' R' + Math.round(r.right));
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs < 12) out.tiny.push(e.textContent.trim().slice(0, 30) + ' ' + fs + 'px');
  });
  const blocks = [...document.querySelectorAll('h1,h2,.lede,.meta,.kicker,.search,.sec-head .link')].filter(e => !skip(e) && e.offsetParent !== null && getComputedStyle(e).position !== 'absolute');
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    const a = blocks[i], b = blocks[j]; if (a.contains(b) || b.contains(a)) continue;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (ix > 4 && iy > 4) out.overlaps.push(a.textContent.trim().slice(0, 24) + ' ✕ ' + b.textContent.trim().slice(0, 24));
  }
  const fsz = s => { const e = document.querySelector(s); return e ? Math.round(parseFloat(getComputedStyle(e).fontSize)) : null; };
  out.scale = { h1: fsz('h1'), h2: fsz('.h2'), lede: fsz('.lede'), body: fsz('body'), meta: fsz('.meta') };
  out.tiny = [...new Set(out.tiny)].slice(0, 12);
  return out;
};
