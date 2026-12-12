'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import type { LandingDictionary } from '@/i18n/dictionary';
import { Emph } from './emph';

const draftKey = 'bharaghor.feedback.v1';
type Text = LandingDictionary['landing']['feedback'];

/** Private until there is a submission service and permission to publish real quotes. */
export function LandingFeedback({ t }: { t: Text }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const el = field.current;
    if (!el || el.value) return;
    try {
      const previous = localStorage.getItem(draftKey);
      if (previous) {
        el.value = previous;
        el.setAttribute('aria-description', t.restored);
      }
    } catch {
      // Users can still write and copy their note when storage is disabled.
    }
  }, [t.restored]);

  function read() {
    const value = field.current?.value.trim();
    if (!value) {
      field.current?.focus();
      setNotice(t.empty);
    }
    return value;
  }
  function save() {
    const value = read();
    if (!value) return;
    try {
      localStorage.setItem(draftKey, value);
      setNotice(t.saved);
    } catch {
      setNotice(t.storageError);
    }
  }
  async function copy() {
    const value = read();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setNotice(t.copied);
    } catch {
      field.current?.select();
      setNotice(t.copyError);
    }
  }
  function clear() {
    try {
      localStorage.removeItem(draftKey);
      if (field.current) field.current.value = '';
      setNotice(t.deleted);
      field.current?.focus();
    } catch {
      setNotice(t.deleteError);
    }
  }

  return (
    <section
      className="section"
      id="feedback"
      data-tint="plaster"
      aria-labelledby="feedback-heading"
    >
      <div className="wrap feedback-layout">
        <div>
          <p className="feedback-label">{t.label}</p>
          <h2 className="h2" id="feedback-heading" data-reveal="lines">
            <Emph text={t.title} />
          </h2>
          <p className="lede">{t.prompt}</p>
        </div>
        <div className="feedback-note">
          <label htmlFor="feedback-text">{t.field}</label>
          <textarea
            id="feedback-text"
            ref={field}
            rows={4}
            maxLength={600}
            aria-describedby="feedback-privacy"
            placeholder={t.placeholder}
            onChange={() => setNotice('')}
          />
          <p id="feedback-privacy" className="meta">
            {t.private}
          </p>
          <div className="feedback-actions">
            <button type="button" className="btn btn--primary" onClick={save}>
              {t.save}
            </button>
            <button type="button" onClick={copy}>
              <Copy size={16} aria-hidden="true" />
              {t.copy}
            </button>
            <button type="button" onClick={clear}>
              <Trash2 size={16} aria-hidden="true" />
              {t.remove}
            </button>
          </div>
          <p role="status" className="feedback-status">
            {notice}
          </p>
        </div>
      </div>
    </section>
  );
}
