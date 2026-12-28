import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';
import { ToastCtx } from './lib';
import { Pic } from './pics';
import { sourceUrl } from '../lib/sources';

/* ───────── toast ───────── */

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((m: string) => {
    setMsg(m);
    setShow(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShow(false), 1900);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className={`fl-toast ${show ? 'show' : ''}`} role="status" aria-live="polite">
        <Icon name="check" />
        <span>{msg}</span>
      </div>
    </ToastCtx.Provider>
  );
}

/* ───────── small building blocks ───────── */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" className="fl-switch" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} />;
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="fl-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ title, subtitle, pic, children }: { title: string; subtitle?: string; pic?: string; children?: ReactNode }) {
  return (
    <div className="fl-head">
      {pic && <Pic name={pic} eager />}
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** A hadith or Quran reference the reader can open and check. */
export function Source({ of }: { of: string }) {
  const url = sourceUrl(of);
  return url ? <a className="ref" href={url} target="_blank" rel="noopener noreferrer">{of}</a> : <>{of}</>;
}
