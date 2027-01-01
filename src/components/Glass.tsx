import React, { useLayoutEffect, useRef, useState } from 'react';
import { useGlassLens } from '../lib/useGlassLens';

/**
 * A Liquid Glass surface. Use it only for things that float above the page:
 * the sidebar, top controls, menus, drawers, dialogs and toasts. Content stays
 * on solid panels, and glass never goes inside glass.
 */
export function Glass({
  as: Tag = 'div',
  thick = false,
  className = '',
  children,
  ...rest
}: {
  as?: 'div' | 'aside';
  /** More opaque, for surfaces that hold forms or long text. */
  thick?: boolean;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useGlassLens<HTMLDivElement>();
  return (
    <Tag ref={ref} className={`glass ${thick ? 'glass-thick' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * The highlight that slides to the active item. Put it first inside a
 * positioned parent, and mark the active child with data-active="true".
 */
export function SlidingHighlight({
  watch,
  className = '',
}: {
  watch: unknown;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const item = parent.querySelector<HTMLElement>('[data-active="true"]');
      if (!item) {
        setBox(null);
        return;
      }
      const a = item.getBoundingClientRect();
      const b = parent.getBoundingClientRect();
      setBox({
        x: a.left - b.left - parent.clientLeft + parent.scrollLeft,
        y: a.top - b.top - parent.clientTop + parent.scrollTop,
        w: a.width,
        h: a.height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`absolute left-0 top-0 pointer-events-none transition-[translate,width,height] duration-[420ms] ease-glass ${className}`}
      style={
        box
          ? { translate: `${box.x}px ${box.y}px`, width: box.w, height: box.h }
          : { display: 'none' }
      }
    />
  );
}
