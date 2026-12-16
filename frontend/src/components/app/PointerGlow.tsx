import { useEffect } from "react";

/**
 * Lights the border of the glass panel under the pointer. Only that panel gets the local
 * --lx / --ly position and data-glow, so a pointer move repaints one panel, not every panel.
 */
export function PointerGlow() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    let current: HTMLElement | null = null;
    let ev: PointerEvent | null = null;
    const apply = () => {
      raf = 0;
      if (!ev) return;
      const el =
        (ev.target as Element | null)?.closest?.<HTMLElement>(".glass, .glass-strong") ?? null;
      if (el !== current) {
        current?.removeAttribute("data-glow");
        current = el;
        current?.setAttribute("data-glow", "");
      }
      if (current) {
        const r = current.getBoundingClientRect();
        current.style.setProperty("--lx", `${ev.clientX - r.left}px`);
        current.style.setProperty("--ly", `${ev.clientY - r.top}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      ev = e;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      current?.removeAttribute("data-glow");
      current = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      onLeave();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);
  return null;
}
