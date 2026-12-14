import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import type { Locale } from '@renthome/i18n/locales';

/** What the landing motion shares with its scroll chapters. */
export interface ScrollContext {
  page: HTMLElement;
  locale: Locale;
  small: boolean;
  touch: boolean;
  /** Settles when the preloader has gone. */
  ready: Promise<void>;
  /** The 3D building's state, tweened by the scroll story. */
  S: Record<string, number>;
  disposers: (() => void)[];
  isAlive: () => boolean;
  byId: <T extends HTMLElement = HTMLElement>(id: string) => T | null;
  on: (target: EventTarget, type: string, fn: EventListener) => void;
  flag: (name: string) => void;
}

/**
 * The scroll-driven chapters: reveals, the hero intro and turning motto line, the deck, the
 * building story and the rest. Loaded after first paint together with GSAP and Lenis, so none of
 * it counts toward the page's first load.
 */
export function runLandingScroll(context: ScrollContext): typeof gsap {
  const { page, locale, small, touch, ready, S, disposers, isAlive } = context;
  const { byId, on, flag } = context;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const ctx = gsap.context(() => undefined, page);
  disposers.push(() => ctx.revert());

  // FAQ: one smooth open and close (320 ms, height only)
  page.querySelectorAll<HTMLDetailsElement>('#faqList details').forEach((item) => {
    const summary = item.querySelector('summary');
    const answer = item.querySelector<HTMLElement>('.ans');
    if (!summary || !answer) return;
    on(summary, 'click', (event) => {
      event.preventDefault();
      if (item.open)
        gsap.to(answer, {
          height: 0,
          duration: 0.32,
          ease: 'power2.inOut',
          onComplete: () => {
            item.open = false;
            answer.style.height = '';
          },
        });
      else {
        item.open = true;
        gsap.fromTo(
          answer,
          { height: 0 },
          {
            height: 'auto',
            duration: 0.32,
            ease: 'power2.out',
            onComplete: () => void (answer.style.height = ''),
          },
        );
      }
    });
  });

  const lenis = new Lenis({ lerp: 0.135, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const drive = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(drive);
  gsap.ticker.lagSmoothing(0);
  disposers.push(() => {
    gsap.ticker.remove(drive);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  });

  // Keep pointer work independent of layout reads.
  const grain = document.createElement('div');
  grain.className = 'grain';
  grain.setAttribute('aria-hidden', 'true');
  page.append(grain);
  disposers.push(() => grain.remove());
  if (!touch) {
    const cursor = page.querySelector<HTMLElement>('.cursor');
    const label = cursor?.querySelector('span');
    if (cursor && label) {
      flag('has-cursor');
      const qx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
      const qy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
      on(window, 'pointermove', (event) => {
        const e = event as PointerEvent;
        qx(e.clientX);
        qy(e.clientY);
        const target = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
        cursor.classList.toggle('big', !!target);
        if (target?.dataset.cursor) label.textContent = target.dataset.cursor;
      });
    }
  }

  void Promise.all([document.fonts.ready, ready]).then(() =>
    ctx.add(() => {
      if (!isAlive()) return;

      // Text reveals: every [data-reveal] rises out of a mask
      page.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const type = el.dataset.reveal === 'words' ? 'words' : 'lines';
        SplitText.create(el, {
          type: type === 'words' ? 'words,lines' : 'lines',
          mask: type,
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self[type], {
              yPercent: 115,
              opacity: 0,
              duration: 0.9,
              ease: 'power4.out',
              stagger: type === 'lines' ? 0.09 : 0.04,
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            }),
        });
      });
      gsap.set('[data-fade]', { opacity: 0 });
      ScrollTrigger.batch('[data-fade]', {
        start: 'top 90%',
        once: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, ease: 'power4.out', stagger: 0.06 },
          ),
      });

      // Hero intro: the frame opens, the words rise (Bangla by word, never by letter), the tag arrives
      const lead = SplitText.create('.hero-h .t', {
        type: locale === 'bn' ? 'words' : 'chars,words',
        mask: 'words',
      });
      const rise = {
        yPercent: 110,
        duration: 1,
        stagger: locale === 'bn' ? 0.08 : 0.02,
        ease: 'power4.out',
      };
      if (small) {
        // Phones skip the opening frame; the motto still rises line by line.
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from(locale === 'bn' ? lead.words : lead.chars, rise, 0.2)
          .from('.rot', { opacity: 0, y: 24, duration: 1 }, 0.55);
      } else {
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from(
            '#stageIn',
            {
              clipPath: 'inset(46% 26% 46% 26% round 28px)',
              duration: 1.7,
              ease: 'expo.inOut',
            },
            0,
          )
          .from('#heroVid', { scale: 1.15, duration: 2.4, ease: 'power3.out' }, 0)
          .from(locale === 'bn' ? lead.words : lead.chars, rise, 0.8)
          .from('.rot', { opacity: 0, y: 30, duration: 1.1 }, 1.15)
          .from(
            '.hero-in',
            { y: 12, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power4.out' },
            1.2,
          )
          .from('.hero .search', { y: 20, opacity: 0, duration: 0.9, ease: 'power4.out' }, 1.3);
      }
      // The motto's second line turns over every few seconds, only while the hero is on screen
      const rot = page.querySelector<HTMLElement>('.hero-h [data-rotate]');
      const word = rot?.querySelector<HTMLElement>('.word');
      const words = (rot?.dataset.rotate ?? '').split('|').filter(Boolean);
      if (rot && word && words.length > 1) {
        let index = 0;
        let onScreen = true;
        const seen = new IntersectionObserver(([entry]) => {
          onScreen = !!entry?.isIntersecting;
        });
        seen.observe(rot);
        const turn = setInterval(() => {
          if (!onScreen || document.hidden) return;
          index = (index + 1) % words.length;
          gsap
            .timeline()
            .to(word, { yPercent: -100, opacity: 0, duration: 0.4, ease: 'power3.in' })
            .call(() => {
              word.textContent = words[index] ?? '';
            })
            .fromTo(
              word,
              { yPercent: 100, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.75, ease: 'expo.out' },
            );
        }, 3200);
        disposers.push(() => {
          clearInterval(turn);
          seen.disconnect();
        });
      }

      gsap
        .timeline({
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5 },
        })
        .fromTo(
          '#stageIn',
          { clipPath: 'inset(0% 0% 0% 0% round 28px)' },
          { clipPath: 'inset(3% 2% 7% 2% round 34px)', ease: 'none' },
          0,
        )
        .to('#heroVid', { scale: 1.12, ease: 'none' }, 0)
        .to('.hero-copy', { yPercent: -18, opacity: 0, ease: 'none' }, 0);

      // Keep the deck slots stable across filters. Revert transforms and pinning
      // on a breakpoint change so the phone row remains natively scrollable.
      const deck = byId('deck');
      const rail = byId('deckEl');
      if (deck && rail) {
        const media = gsap.matchMedia();
        media.add(
          {
            desktop: '(min-width: 1100px) and (min-height: 760px)',
            compact: '(max-width: 1099.98px), (max-height: 759.98px)',
            reduced: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const cards = Array.from(rail.children);
            if (context.conditions?.reduced || !cards.length) return;
            if (!context.conditions?.desktop) {
              gsap.from(cards, {
                x: 56,
                opacity: 0,
                duration: 0.8,
                ease: 'power4.out',
                stagger: 0.08,
                scrollTrigger: { trigger: rail, start: 'top 90%', once: true },
                clearProps: 'transform,opacity',
              });
              return;
            }
            deck.classList.add('deck-animated');
            rail.scrollLeft = 0;
            const mid = (cards.length - 1) / 2;
            const fan = gsap.timeline({
              scrollTrigger: {
                trigger: deck,
                start: 'top top',
                end: '+=130%',
                pin: true,
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            });
            cards.forEach((card, i) => {
              if (i === 0) {
                // The first cover arrives before pinning, so the section is never blank on entry.
                gsap.fromTo(
                  card,
                  { y: 160, rotation: -10 },
                  {
                    y: 0,
                    rotation: -mid * 2.2,
                    ease: 'power2.out',
                    scrollTrigger: {
                      trigger: deck,
                      start: 'top 65%',
                      end: 'top top',
                      scrub: 0.3,
                    },
                  },
                );
                return;
              }
              fan.fromTo(
                card,
                {
                  y: () => innerHeight,
                  rotation: i % 2 ? 5 : -5,
                },
                {
                  y: -i * 6,
                  rotation: (i - mid) * 2.2,
                  duration: 1,
                  ease: 'power3.out',
                },
                (i - 1) * 0.36,
              );
            });
            fan.to(
              cards,
              {
                x: (i) => (i - mid) * Math.min(310, innerWidth / (cards.length + 0.65)),
                y: (i) => Math.abs(i - mid) * 23,
                rotation: (i) => (i - mid) * 5,
                duration: 1.6,
                ease: 'power2.inOut',
              },
              (cards.length - 1) * 0.36 + 0.3,
            );
            fan.to({}, { duration: 0.75 });
            // A keyboard visitor or a direct anchor should reach the open cards.
            const reveal = () => {
              const trigger = fan.scrollTrigger;
              if (trigger && fan.progress() < 0.83)
                lenis.scrollTo(trigger.end - 1, { immediate: true });
            };
            const skip = page.querySelector('a[href="#deck"]');
            const jump = (event: Event) => {
              event.preventDefault();
              const trigger = fan.scrollTrigger;
              if (trigger) lenis.scrollTo(trigger.end - 1);
            };
            const categories = deck.querySelector('.catalogue-types');
            categories?.addEventListener('click', reveal);
            rail.addEventListener('focusin', reveal);
            skip?.addEventListener('click', jump);
            return () => {
              categories?.removeEventListener('click', reveal);
              rail.removeEventListener('focusin', reveal);
              skip?.removeEventListener('click', jump);
              deck.classList.remove('deck-animated');
            };
          },
        );
        disposers.push(() => media.revert());
      }

      // Statement: words fill in as you read
      SplitText.create('#fill', {
        type: 'words',
        onSplit: (self) =>
          gsap.fromTo(
            self.words,
            { opacity: 0.14 },
            {
              opacity: 1,
              stagger: 0.1,
              ease: 'none',
              scrollTrigger: {
                trigger: '#fill',
                start: 'top 78%',
                end: 'bottom 42%',
                scrub: true,
              },
            },
          ),
      });
      gsap.utils.toArray<HTMLElement>('.inl').forEach((el) =>
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: 'left',
          duration: 1,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 75%', once: true },
        }),
      );

      // How, in beats: floors stack, free rooms light up, the camera enters one flat, then its full cost
      gsap.to(S, {
        build: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#how', start: 'top 90%', end: 'top 5%', scrub: 0.34 },
      });
      flag('how-story');
      const how = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: '#how', start: 'top top', end: 'bottom bottom', scrub: 0.45 },
      });
      const bars = page.querySelectorAll('.how-progress b');
      if (small) {
        how
          .to(S, { rot: -0.2, zoom: 1.04, duration: 24 }, 0)
          .to(S, { rot: 0.3, glow: 1, duration: 38 }, 18)
          .to(S, { rot: 0.5, dive: 1, duration: 32 }, 62)
          .to(S, { open: 1, focus: 1, duration: 26, ease: 'power3.out' }, 88)
          .to(S, { dive: 0, focus: 0, rot: 0.9, duration: 26 }, 122)
          .to(S, { explode: 1, zoom: 1.12, cost: 1, duration: 32 }, 134)
          .set({}, {}, 174);
        bars.forEach((bar, k) =>
          how.to(bar, { scaleX: 1, ease: 'none', duration: 43.5 }, k * 43.5),
        );
      } else {
        how
          .to(S, { rot: -0.2, zoom: 1.04, duration: 40 }, 0)
          .to(S, { rot: 0.3, glow: 1, shift: -1, duration: 45 }, 35)
          .to(S, { rot: 0.5, dive: 1, shift: 1, duration: 45 }, 105)
          .to(S, { open: 1, focus: 1, duration: 30, ease: 'power3.out' }, 140)
          .to(S, { dive: 0, focus: 0, rot: 0.9, shift: -1, duration: 40 }, 180)
          .to(S, { explode: 1, zoom: 1.12, cost: 1, duration: 35 }, 200)
          .set({}, {}, 240);
        bars.forEach((bar, k) => how.to(bar, { scaleX: 1, ease: 'none', duration: 60 }, k * 60));
      }
      // One caption at a time, on the same timeline as the camera. On phones
      // the view stays clear above the tabs, even when scrolling backwards.
      const captions = page.querySelectorAll<HTMLElement>('.how-txt');
      const cuts = small ? [0, 39, 84, 136] : [0, 56, 113, 199];
      captions.forEach((caption, i) => {
        const at = cuts[i] ?? 0;
        if (i)
          how.fromTo(
            caption,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 7, ease: 'power2.out' },
            at,
          );
        const next = cuts[i + 1];
        if (next) how.to(caption, { opacity: 0, y: -9, duration: 6, ease: 'power1.in' }, next - 6);
      });
      // Window: push into the city, one window opens into a room
      const w = gsap.timeline({
        scrollTrigger: {
          trigger: '#winPin',
          start: 'top top',
          end: small ? '+=150%' : '+=260%',
          pin: true,
          scrub: 0.7,
          anticipatePin: 1,
        },
      });
      w.fromTo('#winCityW', { scale: 1 }, { scale: 2.6, ease: 'power2.in', duration: 3 }, 0)
        .to('#winT1', { opacity: 0, y: -40, duration: 0.8 }, 1.2)
        .to('#winGlow', { opacity: 0, duration: 0.4 }, 1.8)
        .to(
          '#winMask',
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power3.inOut', duration: 1.6 },
          1.6,
        )
        .to('#winRoom', { scale: 1, ease: 'power2.out', duration: 2.2 }, 1.6)
        .fromTo('#winT2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8 }, 2.9);
      ['.pin-a', '.pin-b', '.pin-c'].forEach((pin, i) => {
        const t = 3.4 + i * 0.45;
        w.to(pin, { opacity: 1, duration: 0.3 }, t)
          .from(`${pin} .pt`, { scale: 0, duration: 0.3 }, t)
          .from(`${pin} .ln2`, { scaleX: 0, duration: 0.4 }, t + 0.1)
          .from(`${pin} .ln2 + *`, { x: -16, opacity: 0, duration: 0.4 }, t + 0.3);
      });
      w.to({}, { duration: 0.8 });
      gsap.from('#winT1', {
        yPercent: 80,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: '#winPin', start: 'top 70%', once: true },
      });

      gsap.from('#sms .msg', {
        opacity: 0,
        y: 16,
        duration: 0.32,
        ease: 'power2.out',
        stagger: 0.5,
        scrollTrigger: { trigger: '#sms', start: 'top 70%', once: true },
      });

      ScrollTrigger.refresh();
    }),
  );
  return gsap;
}
