// QA only, never shipped. Paste or inject, then: await RAH_PERF()
// Scrolls the whole page with native scroll at a steady speed (Lenis stopped) and reports
// frame times, long tasks, LCP and CLS.
window.RAH_PERF = async function ({ pxPerFrame = 14 } = {}) {
  const long = [], shifts = [];
  let lcp = 0;
  const po = [];
  const obs = (type, fn) => { try { const o = new PerformanceObserver(l => l.getEntries().forEach(fn)); o.observe({ type, buffered: true }); po.push(o); } catch (e) {} };
  obs('longtask', e => long.push(Math.round(e.duration)));
  obs('largest-contentful-paint', e => (lcp = Math.round(e.startTime)));
  obs('layout-shift', e => { if (!e.hadRecentInput) shifts.push(e.value); });
  window.RAH && RAH.lenis && RAH.lenis.stop();
  scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 800));
  long.length = 0;
  const frames = [];
  const max = document.documentElement.scrollHeight - innerHeight;
  await new Promise(res => {
    let last = performance.now();
    const step = now => {
      frames.push(now - last); last = now;
      if (scrollY >= max - 1) return res();
      scrollTo(0, Math.min(max, scrollY + pxPerFrame));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  po.forEach(o => o.disconnect());
  frames.shift();
  const sorted = [...frames].sort((a, b) => a - b);
  const pct = p => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))].toFixed(1);
  return {
    frames: frames.length,
    p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), worst: +sorted[sorted.length - 1].toFixed(1),
    over33ms: frames.filter(f => f > 33.4).length,
    longTasksDuringScroll: long.length, longestTask: Math.max(0, ...long),
    lcp, cls: +shifts.reduce((a, b) => a + b, 0).toFixed(3),
    pageHeight: document.documentElement.scrollHeight
  };
};
