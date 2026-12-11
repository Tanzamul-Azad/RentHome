/* Shared motion + content for the three landing prototypes.
   Needs gsap, ScrollTrigger, SplitText and Lenis loaded before this file. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const root = document.documentElement;
  if (reduce) root.classList.add('no-motion');
  if (touch) root.classList.add('touch');
  if (!reduce) document.addEventListener('DOMContentLoaded', () => { const g = document.createElement('div'); g.className = 'grain'; g.setAttribute('aria-hidden', 'true'); document.body.appendChild(g); });

  const U = (id, w = 900) => `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;
  const RAH = {
    img: {
      skyCorner: 'photo-1765396576098-6a44270700d1',   // b2 white building corner, blue sky
      creamTower: 'photo-1568205331515-a08934777f39',  // b3 cream apartment, deep sky
      rooftops: 'photo-1794862545413-be2796a20a86',    // b6 rooftop gardens, dense apartments
      skyline: 'photo-1794863552608-2eccfc5bc86a',     // b7 Dhaka skyline
      aerialDusk: 'photo-1748353671829-f64d0aa1bc51',  // b10 aerial at dusk
      sunsetRoofs: 'photo-1566668094559-20bae87c4855', // b12 sunset over rooftops
      rickshawLane: 'photo-1767330854970-2d5b44fae382',// s1 rickshaws, tree-lined road
      bunkDesk: 'photo-1787784543094-38d1ad52db3a',    // r1 bunk bed and desk
      bunkWindow: 'photo-1555854877-bab0e564b8d5',     // r4 bunk by window
      dormWood: 'photo-1709805619372-40de3f158e83'     // r6 wooden bunks, light
    },
    U,
    vid: {
      skyline: 'https://videos.pexels.com/video-files/39376096/16763517_1920_1080_30fps.mp4',
      skylineSm: 'https://videos.pexels.com/video-files/39376096/16763495_1280_720_30fps.mp4',
      dusk: 'https://videos.pexels.com/video-files/36243438/15370118_1920_1080_30fps.mp4',
      duskSm: 'https://videos.pexels.com/video-files/36243438/15370112_1280_720_30fps.mp4',
      rickshaw: 'https://videos.pexels.com/video-files/36478979/15468417_1920_1080_24fps.mp4',
      rickshawSm: 'https://videos.pexels.com/video-files/36478979/15468416_1280_720_24fps.mp4',
      vertical: 'https://videos.pexels.com/video-files/34764770/14738096_720_1280_24fps.mp4',
      // Pexels 39790832, aerial Dhaka at sunset: warm, sky room for the headline, 1.7 MB (960) to 8.1 MB (2560)
      // every size Pexels offers for this clip, smallest first: [width, url]. The page picks the smallest one that is
      // sharp for the screen (CSS size x pixel ratio, cover-cropped), capped at 2560 on desktop and 1920 on phones.
      sunsetFiles: [[960,'https://videos.pexels.com/video-files/39790832/16969378_960_540_60fps.mp4'],[1280,'https://videos.pexels.com/video-files/39790832/16969381_1280_720_60fps.mp4'],[1920,'https://videos.pexels.com/video-files/39790832/16969384_1920_1080_60fps.mp4'],[2560,'https://videos.pexels.com/video-files/39790832/16969386_2560_1440_60fps.mp4']],
      sunsetPoster: 'https://images.pexels.com/videos/39790832/4k-dhaka-city-4k-drone-video-dhaka-4k-drone-dhaka-city-4k-drone-39790832.jpeg?auto=compress&cs=tinysrgb&w='
    },
    listings: [
      { img: U('photo-1725779333925-1df900a8e1bb', 800), price: '৳8,500', basis: 'room / month', loc: 'Rampura · 12 min to EWU', fresh: 'Confirmed 2 h ago', proof: ['Owner permission · 7 Dec', 'Female only'] },
      { img: U('photo-1787784543094-38d1ad52db3a', 800), price: '৳5,800', basis: 'seat / month', loc: 'Banasree · 20 min to EWU', fresh: 'Confirmed 5 h ago', proof: ['Visited · 5 Dec', 'Gas line'] },
      { img: U('photo-1697899131342-2f311347f1c5', 800), price: '৳9,200', basis: 'room / month', loc: 'Rampura · 25 min to Gulshan 1', fresh: 'Confirmed 9 h ago', proof: ['Owner permission · 2 Dec', 'IPS backup'] },
      { img: U('photo-1784886330082-a628b99fae8a', 800), price: '৳4,800', basis: 'seat / month', loc: 'Banasree · 15 min to EWU', fresh: 'Confirmed today', proof: ['Photos on site · 8 Dec', 'Male only'] },
      { img: U('photo-1732347211762-7dcb2f1a5fc8', 800), price: '৳6,500', basis: 'seat / month', loc: 'Aftabnagar · 6 min walk to EWU', fresh: 'Confirmed 1 h ago', proof: ['Visited · 9 Dec', 'Meals included'] }
    ]
  };
  window.RAH = RAH;

  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const heart = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
  RAH.renderCards = function (el, items = RAH.listings) {
    el.innerHTML = items.map(l => `
      <article class="card" data-cursor="View">
        <div class="ph"><img src="${l.img}" alt="" loading="lazy"><span class="fresh"><span class="dot"></span>${l.fresh}</span><button class="save" aria-label="Save">${heart}</button></div>
        <div class="body">
          <div class="price num">${l.price} <small>${l.basis}</small></div>
          <div class="loc">${l.loc}</div>
          <div class="peek">2 checks on record</div>
          <div class="proof">${l.proof.map(p => `<span class="ev">${check}${p}</span>`).join('')}</div>
        </div>
      </article>`).join('');
  };

  RAH.start = function (heroTimeline) {
    // data-motion="steady" on <html>: landing rule DESIGN_DIRECTION 4.5.1 (chapters move, components stay still)
    const steady = root.dataset.motion === 'steady';
    if (!window.gsap) { root.classList.add('no-motion'); return; }
    gsap.registerPlugin(ScrollTrigger, SplitText);
    if (reduce) { root.classList.add('is-ready'); return; }

    // Smooth scroll
    if (window.Lenis) {
      const lenis = new Lenis({ lerp: 0.09 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      RAH.lenis = lenis;
    }

    // wait for fonts and, where a page has one, the preloader (shared/loading.js)
    Promise.all([document.fonts.ready, window.RAH_READY]).then(() => {
      root.classList.add('is-ready');
      // Text reveals: every [data-reveal] rises out of a mask
      document.querySelectorAll('[data-reveal]').forEach(el => {
        const type = el.dataset.reveal || 'lines';
        const onLoad = el.hasAttribute('data-onload');
        SplitText.create(el, {
          type: type === 'chars' ? 'chars,words,lines' : type === 'words' ? 'words,lines' : 'lines',
          mask: type === 'chars' ? 'lines' : type,
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self[type], {
              yPercent: 115, rotate: type === 'lines' && !steady ? 2 : 0, opacity: 0,
              duration: steady ? (type === 'chars' ? 0.8 : 0.9) : (type === 'chars' ? 0.9 : 1.1), ease: steady ? 'power4.out' : 'expo.out',
              stagger: type === 'lines' ? 0.09 : type === 'words' ? 0.04 : 0.018,
              delay: onLoad ? parseFloat(el.dataset.delay || 0) : 0,
              scrollTrigger: onLoad ? null : { trigger: el, start: 'top 88%', once: true }
            });
          }
        });
      });
      if (heroTimeline) heroTimeline();
      ScrollTrigger.refresh();
    });

    // Rotating word inside the To-Let tag; tag width animates to fit
    document.querySelectorAll('[data-rotate]').forEach(tag => {
      const words = tag.dataset.rotate.split('|');
      const w = tag.querySelector('.word');
      let i = 0;
      const measure = txt => { const s = w.cloneNode(); s.textContent = txt; s.style.cssText = 'position:absolute;visibility:hidden'; tag.appendChild(s); const x = s.getBoundingClientRect().width; s.remove(); return x; };
      setInterval(() => {
        i = (i + 1) % words.length;
        const next = words[i];
        gsap.to(w, { yPercent: -120, duration: 0.45, ease: 'power3.in', onComplete() {
          const extra = tag.getBoundingClientRect().width - w.getBoundingClientRect().width;
          w.textContent = next;
          gsap.to(tag, { width: measure(next) + extra, duration: 0.6, ease: 'expo.out' });
          gsap.fromTo(w, { yPercent: 120 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' });
        } });
      }, 2600);
    });

    // Image reveal on scroll: clip opens, image settles
    document.querySelectorAll('[data-img-reveal]').forEach(box => {
      const img = box.querySelector('img');
      gsap.fromTo(box, { clipPath: 'inset(16% 10% 16% 10% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: box, start: 'top 90%', end: 'top 35%', scrub: 0.6 } });
      if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 90%', end: 'bottom top', scrub: 0.6 } });
    });

    // Parallax helper
    document.querySelectorAll('[data-parallax]').forEach(el => {
      gsap.to(el, { yPercent: parseFloat(el.dataset.parallax), ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top top', end: 'bottom top', scrub: true } });
    });

    // Count-up numbers (en-IN grouping: 1,20,000)
    document.querySelectorAll('[data-count]').forEach(el => {
      const end = +el.dataset.count, pre = el.dataset.prefix || '';
      const o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true }, onUpdate() { el.textContent = pre + Math.round(o.v).toLocaleString('en-IN'); } });
    });

    // Staggered entrance for cards and [data-stagger] children
    document.querySelectorAll('[data-stagger]').forEach(g => {
      gsap.from(g.children, { y: steady ? 16 : 60, opacity: 0, rotateX: steady ? 0 : -12, duration: steady ? 0.8 : 1.1, ease: steady ? 'power4.out' : 'expo.out', stagger: 0.09, scrollTrigger: { trigger: g, start: 'top 85%', once: true } });
    });

    // Small text and blocks: fade-rise in batches
    ScrollTrigger.batch('[data-fade]', { start: 'top 90%', once: true, onEnter: els => steady
      ? gsap.fromTo(els, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power4.out', stagger: 0.06 })
      : gsap.fromTo(els, { y: 36, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', stagger: 0.08 }) });
    gsap.set('[data-fade]', { opacity: 0 });

    // Hover list: an image follows the cursor and reveals with a clip
    document.querySelectorAll('[data-hover-list]').forEach(list => {
      const fig = list.querySelector('.hl-fig'); if (!fig || touch) return;
      const imgs = [...fig.querySelectorAll('img')];
      const qx = gsap.quickTo(fig, 'x', { duration: 0.7, ease: 'power3' }), qy = gsap.quickTo(fig, 'y', { duration: 0.7, ease: 'power3' });
      let lastX = 0;
      list.addEventListener('pointermove', e => { const r = list.getBoundingClientRect(); qx(e.clientX - r.left); qy(e.clientY - r.top); if (!steady) gsap.to(fig, { rotate: gsap.utils.clamp(-8, 8, (e.clientX - lastX) * 0.4), duration: 0.6 }); lastX = e.clientX; });
      list.querySelectorAll('[data-i]').forEach(row => {
        row.addEventListener('pointerenter', () => {
          const i = +row.dataset.i;
          imgs.forEach((im, k) => gsap.to(im, { clipPath: k === i ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', scale: k === i ? 1 : 1.2, duration: 0.7, ease: 'expo.out' }));
          gsap.to(fig, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
        });
      });
      list.addEventListener('pointerleave', () => gsap.to(fig, { opacity: 0, scale: 0.85, duration: 0.4 }));
    });

    if (touch) return;

    // Card tilt + cursor spotlight (steady: spotlight only, no tilt)
    document.addEventListener('pointermove', e => {
      const c = e.target.closest('.card');
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
      if (!steady) gsap.to(c, { rotateY: (x - 0.5) * 9, rotateX: -(y - 0.5) * 9, duration: 0.6, ease: 'power3.out' });
    });
    document.querySelectorAll('.cards').forEach(g => g.addEventListener('pointerout', e => {
      const c = e.target.closest('.card');
      if (c && !c.contains(e.relatedTarget)) gsap.to(c, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1,0.55)' });
    }));

    // Magnetic buttons
    if (!steady) document.querySelectorAll('[data-magnetic]').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.5, ease: 'power3.out' }); });
      b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,0.5)' }));
    });

    // Cursor
    const cur = document.querySelector('.cursor');
    if (cur) {
      root.classList.add('has-cursor');
      const label = cur.querySelector('span');
      const qx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
      addEventListener('pointermove', e => {
        qx(e.clientX); qy(e.clientY);
        const t = e.target.closest('[data-cursor]');
        cur.classList.toggle('big', !!t);
        if (t) label.textContent = t.dataset.cursor;
      });
    }
  };

  // Search tab pill
  RAH.tabs = function (el) {
    const pill = el.querySelector('.pill'), btns = [...el.querySelectorAll('button')];
    const move = b => { pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; btns.forEach(x => x.classList.toggle('on', x === b)); };
    btns.forEach(b => b.addEventListener('click', () => move(b)));
    document.fonts.ready.then(() => move(btns.find(b => b.classList.contains('on')) || btns[0]));
  };
})();
