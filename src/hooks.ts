import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

export const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** True when the visitor (or the in-page toggle) asked for reduced motion. Read at event time, never during render. */
export const isReduced = () => typeof document !== "undefined" && document.documentElement.dataset.motion === "reduced";

/** Flips to `true` once the element scrolls into view (and, by default, stays true). */
export function useInView<T extends Element>(opts: { rootMargin?: string; threshold?: number; once?: boolean } = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const { rootMargin = "0px 0px -8% 0px", threshold = 0.08, once = true } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin, threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, threshold, once]);
  return [ref, inView] as const;
}

/**
 * Pointer-driven 3D tilt. Spread the returned handlers on the element and style it with
 * transform: rotateX(var(--rx)) rotateY(var(--ry)); --mx/--my drive the specular glare.
 */
export function useTilt<T extends HTMLElement>(max = 9) {
  const ref = useRef<T>(null);
  const raf = useRef(0);
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    delete el.dataset.active;
  };
  const onPointerMove = (e: RPointerEvent<T>) => {
    if (e.pointerType === "touch" || isReduced()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--ry", `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-(py - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      el.dataset.active = "1";
    });
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { ref, onPointerMove, onPointerLeave: reset, onBlur: reset };
}

/** Writes --p (0 → 1 as the element travels through the viewport) onto the element. Only runs while it is near the viewport. */
export function useScrollVar<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let near = true;
    const update = () => {
      raf = 0;
      if (isReduced()) {
        el.style.setProperty("--p", "0.5");
        return;
      }
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (near && !raf) raf = requestAnimationFrame(update);
    };
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) onScroll(); }, { rootMargin: "20% 0px" })
        : null;
    io?.observe(el);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return ref;
}

/** Eased count-up that starts when `start` flips to true. */
export function useCountUp(target: number, start: boolean, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (isReduced()) { setV(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, target, ms]);
  return start ? v : 0;
}

/** Marks which child section is centred in the viewport (used by the scroll-driven journey). */
export function useActiveSection(count: number) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = refs.current.indexOf(e.target as HTMLElement);
            if (i >= 0) setActive(i);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return { active, setRef: (i: number) => (el: HTMLElement | null) => { refs.current[i] = el; } };
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 96;
  window.scrollTo({ top: y, behavior: isReduced() ? "auto" : "smooth" });
}

/** Hero effects: scroll parallax (--p) plus pointer parallax (--px / --py, -0.5…0.5) for the 3D leaves. */
export function useHeroFx<T extends HTMLElement>() {
  const ref = useScrollVar<T>();
  const onPointerMove = (e: RPointerEvent<T>) => {
    if (e.pointerType === "touch" || isReduced()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return { ref, onPointerMove };
}
