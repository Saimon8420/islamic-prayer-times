import { memo } from 'react';
import { useTheme } from '../hooks/useTheme';
import { Moon } from './SkyCard';

/** Still pictures made by `npm run gen:scenes`: each is its own small file, loaded when it comes near the screen and kept for offline use. */
const FILES = import.meta.glob<string>('../assets/pics/*.svg', { query: '?url&no-inline', import: 'default', eager: true });
const src = (name: string) => FILES[`../assets/pics/pic-${name}.svg`];

/** eager: for pictures at the top of a page, which are seen at once. */
export const Pic = memo(function Pic({ name, className = 'pic', eager }: { name: string; className?: string; eager?: boolean }) {
  return <img src={src(name)} alt="" className={className} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />;
});

/** The arches behind the tasbih; computers only, so a phone never loads them. */
export const Arches = memo(function Arches() {
  const { isDark } = useTheme();
  return <img src={src(isDark ? 'arch-dark' : 'arch')} alt="" className="tas-arch" loading="lazy" decoding="async" draggable={false} />;
});

/** A small night sky with the moon of that Hijri day. */
export const MoonPic = memo(function MoonPic({ day }: { day: number }) {
  return <span className="pic moon-pic" aria-hidden="true"><Moon day={day} /></span>;
});
