import { Wordmark } from '@/components/wordmark';

/**
 * The branded preloader. The document script in public/preloader-gate.js decides whether to
 * show it. LandingMotion tracks fonts and the hero video before releasing it.
 */
export function PreloaderGate({ name }: { name: string }) {
  return (
    <div className="preloader" aria-hidden="true">
      <span className="brand">
        <Wordmark name={name} />
      </span>
      <span className="pl-bar">
        <b />
      </span>
    </div>
  );
}
