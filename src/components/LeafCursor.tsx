import { useEffect, useRef } from "react";
import meta from "../cursor-meta.json";
import { asset } from "../config";

/** Rendered size of the cursor leaf in CSS px (the supplied PNG is 96 px wide, so it stays sharp on retina screens). */
const WIDTH = 38;
const HEIGHT = Math.round((WIDTH * meta.h) / meta.w);
const INTERACTIVE = 'a[href], button, [role="button"], summary, label[for], select, input[type="checkbox"], input[type="radio"], input[type="submit"], [data-cursor="grow"]';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';

/**
 * Custom betel-leaf cursor.
 *  – the supplied leaf image (real outline and transparency), pivoting around its tip so the tip is the click point
 *  – eased follow, tilt by direction of travel, grows over links and buttons, shrinks on press
 *  – pointer-events: none, so selection, clicks and focus behave exactly as without it
 *  – only enabled for fine pointers that can hover (never touch / mobile); the native cursor returns over text fields,
 *    when the window is left, and while a dialog is open
 */
export function LeafCursor() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const html = document.documentElement;
    html.classList.add("has-leaf-cursor");

    let tx = -100, ty = -100, x = -100, y = -100, rot = 0, scale = 1, targetScale = 1, raf = 0, seen = false, down = false, last = 0;
    let lastTarget: Element | null = null;
    let isText = false;
    let isInteractive = false;
    const reduced = () => html.dataset.motion === "reduced";

    const frame = (now = performance.now()) => {
      raf = 0;
      // easing is time based, so the follow feels the same at 60 Hz, 144 Hz or on a busy page
      const steps = Math.min(6, Math.max(0.5, (now - (last || now - 16.7)) / 16.7));
      last = now;
      const ease = (per: number) => 1 - Math.pow(1 - per, steps);
      const k = reduced() ? 1 : ease(0.38);
      const dx = tx - x, dy = ty - y;
      x += dx * k; y += dy * k;
      // tilt follows travel: horizontal speed leans the leaf, eased back to rest
      const lean = reduced() ? 0 : Math.max(-28, Math.min(28, dx * 1.1 - dy * 0.35));
      rot += (lean - rot) * ease(0.18);
      scale += (targetScale - scale) * ease(0.22);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || Math.abs(rot) > 0.15 || Math.abs(scale - targetScale) > 0.003) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; x = tx; y = ty; el.dataset.on = "1"; }
      const t = e.target as Element | null;
      if (t !== lastTarget) {
        lastTarget = t;
        isText = !!t?.closest?.(TEXT);
        isInteractive = !!t?.closest?.(INTERACTIVE);
        el.dataset.text = isText ? "1" : "";
      }
      targetScale = down ? 0.86 : isInteractive ? 1.2 : 1;
      kick();
    };
    const onDown = () => { down = true; targetScale = 0.86; kick(); };
    const onUp = () => { down = false; targetScale = 1; kick(); };
    const onLeave = () => { el.dataset.on = ""; seen = false; };
    const onTouch = (e: PointerEvent) => { if (e.pointerType === "touch") { el.dataset.on = ""; html.classList.remove("has-leaf-cursor"); } };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointerdown", onTouch, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("has-leaf-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointerdown", onTouch);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div ref={root} className="leaf-cursor" aria-hidden="true" style={{ width: WIDTH, height: HEIGHT, transformOrigin: `${meta.tipX * 100}% ${meta.tipY * 100}%` }}>
      <img src={asset("img/cursor-leaf.png")} width={WIDTH} height={HEIGHT} alt="" draggable={false} />
    </div>
  );
}
