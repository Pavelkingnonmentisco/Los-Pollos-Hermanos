import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cx } from '../lib/format';

export type LightboxItem = { src: string; title: string; caption?: string };

type Props = {
  items: LightboxItem[];
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
};

export default function Lightbox({ items, index, onClose, onIndexChange }: Props) {
  const open = index !== null && index >= 0 && index < items.length;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') onIndexChange(((index ?? 0) + 1) % items.length);
      if (event.key === 'ArrowLeft') onIndexChange(((index ?? 0) - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, index, items.length, onClose, onIndexChange]);

  if (!open) return null;
  const item = items[index as number];

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <button type="button" className="lightbox__close" onClick={onClose} aria-label="Chiudi">
        <X size={22} />
      </button>
      {items.length > 1 && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--prev"
          onClick={(event) => {
            event.stopPropagation();
            onIndexChange(((index as number) - 1 + items.length) % items.length);
          }}
          aria-label="Precedente"
        >
          <ChevronLeft size={26} />
        </button>
      )}
      <figure className={cx('lightbox__figure', item.src.startsWith('/menu/') && 'lightbox__figure--menu')} onClick={(event) => event.stopPropagation()}>
        <img src={item.src} alt={item.title} />
        <figcaption>
          <strong>{item.title}</strong>
          {item.caption && <span>{item.caption}</span>}
        </figcaption>
      </figure>
      {items.length > 1 && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--next"
          onClick={(event) => {
            event.stopPropagation();
            onIndexChange(((index as number) + 1) % items.length);
          }}
          aria-label="Successiva"
        >
          <ChevronRight size={26} />
        </button>
      )}
      <div className="lightbox__count">
        {(index as number) + 1} / {items.length}
      </div>
    </div>
  );
}
