'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

/** Chrome's offer to put the site on the home screen. Not in TypeScript's DOM types yet. */
interface InstallOffer extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Puts the site on the home screen where the browser lets us ask; elsewhere it says how. */
export function AppInstall({ install, how }: { install: string; how: string }) {
  const [offer, setOffer] = useState<InstallOffer | null>(null);
  useEffect(() => {
    const keep = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallOffer);
    };
    window.addEventListener('beforeinstallprompt', keep);
    return () => window.removeEventListener('beforeinstallprompt', keep);
  }, []);
  if (!offer) return <p className="app-how">{how}</p>;
  return (
    <button
      type="button"
      className="btn app-install"
      onClick={() => {
        // A browser answers one offer once
        void offer.prompt();
        setOffer(null);
      }}
    >
      <Plus aria-hidden="true" size={18} />
      {install}
    </button>
  );
}
