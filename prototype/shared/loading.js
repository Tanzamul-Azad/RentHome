// Loading states. Load in <head> (it is tiny and runs before first paint).
// 1. Preloader: first visit in a session only. Tracks real work (fonts, the hero poster,
//    the first video frame), never stays longer than 1.6 s, never flashes for less than 0.45 s.
//    Skipped under reduced motion and Save-Data. Exposes window.RAH_READY, which resolves
//    when the page may start its intro (shared.js waits for it).
// 2. Skeletons: media boxes whose image has not loaded yet shimmer, then the image fades in.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  let seen = false;
  try { seen = sessionStorage.getItem('rah-seen') === '1'; } catch (e) {}
  let release;
  window.RAH_READY = new Promise(r => (release = r));

  if (seen || reduce || saveData) { release(); }
  else {
    root.classList.add('pl-on');
    const t0 = performance.now();
    const tasks = [];
    const track = p => tasks.push(p.catch(() => {}).then(() => { done++; setP(done / tasks.length); }));
    let done = 0;
    const setP = p => { const b = document.querySelector('.pl-bar b'); b && b.style.setProperty('--p', p.toFixed(3)); };
    const finish = () => {
      if (root.classList.contains('pl-done')) return;
      setP(1);
      const wait = Math.max(0, 450 - (performance.now() - t0));
      setTimeout(() => {
        root.classList.add('pl-done');
        try { sessionStorage.setItem('rah-seen', '1'); } catch (e) {}
        release();
      }, wait + 180);
    };
    track(document.fonts ? document.fonts.ready : Promise.resolve());
    document.addEventListener('DOMContentLoaded', () => {
      const v = document.querySelector('video[autoplay]');
      if (v && v.poster) track(new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = v.poster; }));
      if (v) track(new Promise(r => { if (v.readyState >= 2) r(); else { v.addEventListener('loadeddata', r, { once: true }); v.addEventListener('error', r, { once: true }); } }));
      Promise.all(tasks).then(finish);
    });
    setTimeout(finish, 1600);
  }

  // Skeletons for images that are still loading
  const SKIP = '.preloader, .tints, .hero, .lens, nav, footer, .maplibregl-map';
  const skeleton = () => {
    document.querySelectorAll('img').forEach(img => {
      if (img.closest(SKIP) || (img.complete && img.naturalWidth)) return;
      if (!img.getAttribute('src')) return;
      const box = img.parentElement;
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      box.classList.add('sk');
      const off = () => { box.classList.remove('sk'); img.classList.add('sk-in'); };
      img.addEventListener('load', off, { once: true });
      img.addEventListener('error', () => box.classList.remove('sk'), { once: true });
    });
  };
  document.addEventListener('DOMContentLoaded', skeleton);
  window.RAH_SKELETON = skeleton; // call again after rendering new cards
})();
