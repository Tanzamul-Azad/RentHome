import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

/** What the landing motion shares with its scroll chapters. */
export interface ScrollContext {
  page: HTMLElement;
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
 * The scroll-driven chapters: reveals, the deck, the building story and the rest. Loaded
 * after first paint together with GSAP and Lenis, so none of it counts toward the first load.
 */
export function runLandingScroll(context: ScrollContext): void {
  const { page, small, touch, ready, S, disposers, isAlive } = context;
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

  if (!touch) {
    const cursor = page.querySelector<HTMLElement>('.cursor');
    const label = cursor?.querySelector('span');
    if (cursor && label) {
      flag('has-cursor');
      const qx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
      const qy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
      const at = { x: 0, y: 0 };
      const over = (element: Element | null) => {
        const target = element?.closest<HTMLElement>('[data-cursor]');
        cursor.classList.toggle('big', !!target);
        if (target?.dataset.cursor) label.textContent = target.dataset.cursor;
      };
      on(window, 'pointermove', (event) => {
        const e = event as PointerEvent;
        [at.x, at.y] = [e.clientX, e.clientY];
        qx(at.x);
        qy(at.y);
        over(e.target as Element);
      });
      // Scrolling moves the page under a pointer that stays still.
      on(window, 'scroll', () => {
        if (cursor.classList.contains('big')) over(document.elementFromPoint(at.x, at.y));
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
          linesClass: 'rise',
          wordsClass: 'rise',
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
            // Approach moves only the rail. The reversible timeline owns every card
            // transform, even when a quick upward flick crosses both triggers.
            gsap.set(cards[0]!, { rotation: -mid * 2.2 });
            gsap.fromTo(
              rail,
              { yPercent: -50, y: 160, rotation: -5 },
              {
                yPercent: -50,
                y: 0,
                rotation: 0,
                ease: 'power2.out',
                scrollTrigger: { trigger: deck, start: 'top 65%', end: 'top top', scrub: true },
              },
            );
            let direction = 0;
            let edge = 0;
            const fan = gsap.timeline({
              onComplete: () => deck.classList.add('deck-open'),
              scrollTrigger: {
                trigger: deck,
                start: 'top top',
                end: '+=100',
                pin: true,
                toggleActions: 'none none none none',
                onUpdate: (trigger) => {
                  const { animation, progress, isActive } = trigger;
                  if (!animation) return;
                  const turning = direction !== trigger.direction;
                  // Ignore tiny trackpad rebounds without restarting the animation.
                  if (direction && turning && isActive && Math.abs(progress - edge) < 0.05) return;
                  edge = progress;
                  direction = trigger.direction;
                  if (direction < 0) deck.classList.remove('deck-open');
                  if (turning) animation.timeScale(0.85);
                  animation.reversed(direction < 0).paused(false);
                },
                invalidateOnRefresh: true,
              },
            });
            // Let one gesture finish on its own. Faster gestures advance the clock,
            // but the fan must also finish before the cards scroll out of view.
            const pace = () => {
              const trigger = fan.scrollTrigger;
              if (!trigger || !fan.isActive()) return;
              const travel = Math.abs(lenis.targetScroll - lenis.animatedScroll);
              const speed = gsap.utils.clamp(0.85, 4, 0.7 + travel / 260);
              if (speed > Math.abs(fan.timeScale())) fan.timeScale(direction * speed);
              const exit = direction > 0 ? trigger.end : trigger.start;
              const distance = direction * (lenis.animatedScroll - exit);
              const minimum = gsap.utils.clamp(0, 1, (distance - 30) / (innerHeight * 0.48));
              const played = direction > 0 ? fan.progress() : 1 - fan.progress();
              if (minimum > played) fan.progress(direction > 0 ? minimum : 1 - minimum);
            };
            lenis.on('scroll', pace);
            // No overlap: on rewind, a still-running rise would overwrite the fan's
            // y and rotation for the last cards and jerk them out of the stack.
            fan.fromTo(
              cards.slice(1),
              { y: () => innerHeight, rotation: (i) => (i % 2 ? -5 : 5) },
              {
                y: (i) => -(i + 1) * 6,
                rotation: (i) => (i + 1 - mid) * 2.2,
                duration: 0.5,
                stagger: 0.1,
                ease: 'power2.out',
              },
            );
            fan.to(cards, {
              x: (i) => (i - mid) * Math.min(310, innerWidth / (cards.length + 0.65)),
              y: (i) => Math.abs(i - mid) * 23,
              rotation: (i) => (i - mid) * 5,
              duration: 0.8,
              ease: 'power1.inOut',
            });
            // A keyboard visitor or a direct anchor should reach the open cards.
            const reveal = () => {
              const trigger = fan.scrollTrigger;
              if (trigger && fan.progress() < 1) {
                if (scrollY < trigger.start) lenis.scrollTo(trigger.start + 1, { immediate: true });
                fan.play().progress(1);
              }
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
              lenis.off('scroll', pace);
              deck.classList.remove('deck-animated', 'deck-open');
            };
          },
        );
        disposers.push(() => media.revert());
      }

      // How, in beats: floors stack, free rooms light up, the camera enters one flat, then its full cost
      gsap.to(S, {
        build: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#how', start: 'top 90%', end: 'top 5%', scrub: 0.34 },
      });
      flag('how-story');
      const stage = byId('how');
      const areas = byId('areas');
      const how = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          // The story is over when the map starts to rise over the street
          end: () => {
            const covered = areas ? -parseFloat(getComputedStyle(areas).marginTop) : 0;
            return `+=${(stage?.offsetHeight ?? 0) - innerHeight - covered}`;
          },
          scrub: 0.45,
          invalidateOnRefresh: true,
        },
      });
      const bars = page.querySelectorAll('.how-progress b');
      // Pressing a lit window carries on to the chapter that opens that flat.
      const street = byId('bld');
      if (street)
        on(street, 'open-flat', () => {
          const trigger = how.scrollTrigger;
          if (trigger)
            lenis.scrollTo(gsap.utils.interpolate(trigger.start, trigger.end, 0.68), {
              duration: 1.8,
            });
        });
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
      const hazes = page.querySelectorAll<HTMLElement>('.how-haze');
      const cuts = small ? [0, 39, 84, 136] : [0, 56, 113, 199];
      captions.forEach((caption, i) => {
        const at = cuts[i] ?? 0;
        const haze = hazes[i % 2] ?? null;
        if (i)
          how.fromTo(
            caption,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 7, ease: 'power2.out' },
            at,
          );
        const next = cuts[i + 1];
        if (next) how.to(caption, { opacity: 0, y: -9, duration: 6, ease: 'power1.in' }, next - 6);
        how.fromTo(haze, { opacity: i ? 0 : 1 }, { opacity: 1, duration: i ? 7 : 0.01 }, at);
        if (next) how.to(haze, { opacity: 0, duration: 6 }, next - 6);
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
}
