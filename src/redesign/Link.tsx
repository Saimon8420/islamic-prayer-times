import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigate } from './router';

/** A real link (search engines and "open in new tab" work) that changes the page without reloading. */
export function Link({ to, keepScroll, onClick, ...rest }: { to: string; keepScroll?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { keepScroll });
  };
  return <a href={to} onClick={click} {...rest} />;
}
