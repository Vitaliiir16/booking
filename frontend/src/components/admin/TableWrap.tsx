import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A wide table scrolls inside its own frame, so the page never scrolls sideways. The frame joins
 * the Tab order only while it really scrolls (so a keyboard can reach the hidden columns); a
 * table that fits, or the card layout of a narrow screen, adds no empty Tab stop.
 */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const update = () => setScrolls(element.scrollWidth > element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frame} className="table-wrap" role="region" aria-label={label} tabIndex={scrolls ? 0 : undefined}>
      <table className="data">{children}</table>
    </div>
  );
}
