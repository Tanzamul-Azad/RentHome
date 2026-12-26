'use client';

import { useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@findspace/ui/button';
import type { ShareProps } from './share-listing';

export default function ShareActions({ t, title, url }: ShareProps & { url: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t.copied);
    } catch {
      field.current?.select();
      setStatus(t.manual);
    }
  };
  return (
    <>
      <label className="my-4 block">
        {title}
        <input
          ref={field}
          value={url}
          readOnly
          onFocus={(e) => e.target.select()}
          className="mt-2 h-12 w-full rounded-sm border border-line-strong bg-tint-sky px-3 text-base"
        />
      </label>
      <Button block onClick={() => void copy()}>
        {status === t.copied ? (
          <Check className="motion-check" aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
        <span key={status} className="motion-feedback">
          {status === t.copied ? t.copied : t.copy}
        </span>
      </Button>
      {url && typeof navigator.share === 'function' && (
        <Button
          block
          variant="secondary"
          className="mt-3"
          onClick={async () => {
            try {
              await navigator.share({ title, url });
            } catch (e) {
              if (!(e instanceof DOMException && e.name === 'AbortError')) setStatus(t.manual);
            }
          }}
        >
          {t.openShare}
        </Button>
      )}
      <p role="status" className={status === t.manual ? 'mt-2 text-sm text-navy' : 'sr-only'}>
        {status}
      </p>
    </>
  );
}
