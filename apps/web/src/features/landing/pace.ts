/** How long the page must have stood still before a heavy piece of set-up may run, in ms. */
const STILL = 160;

export interface Pace {
  /**
   * Waits for a good moment for one piece of heavy set-up: the page stands still and the browser
   * is idle. When `isClose` says the visitor is about to arrive, pieces run one frame apart.
   */
  turn: (isClose: () => boolean) => Promise<void>;
  stop: () => void;
}

/** Keeps heavy set-up (the 3D street, the map) out of the way of scrolling. */
export function createPace(): Pace {
  let live = true;
  let moved = 0;
  const note = () => {
    moved = performance.now();
  };
  addEventListener('scroll', note, { passive: true });

  return {
    turn: (isClose) =>
      new Promise((resolve, reject) => {
        const look = () => {
          if (!live) return reject(new Error('The page has gone.'));
          if (isClose()) return void requestAnimationFrame(() => setTimeout(resolve));
          const wait = STILL - (performance.now() - moved);
          if (wait > 0) setTimeout(look, wait);
          else if ('requestIdleCallback' in window)
            requestIdleCallback(() => resolve(), { timeout: 500 });
          else setTimeout(resolve, 16);
        };
        look();
      }),
    stop: () => {
      live = false;
      removeEventListener('scroll', note);
    },
  };
}
