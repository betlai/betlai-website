import { useEffect, useRef } from "react";
import { asset } from "../config";
import { isReduced } from "../hooks";
import { Img, Tilt } from "./ui";
import { createWaterLayer, type TexSource, type WaterLayer } from "./water";

const T0 = 0.25;        // seconds before the droplet starts to fall
const FORM = 3.0;       // seconds the water takes to spread and become the picture
const LAND = 0.6;       // seconds the finished picture takes to settle over the water
const CSS_FORM = 2.2;   // same, for the CSS-only version used when WebGL2 is missing
const RIPPLES_END = 7.5; // seconds after the hit when the last ring has died away
const RADIUS = 26;      // the card's corner radius, in design px (one design px = 1/16 rem; the whole page scales with the root font size)

/** Spray particles thrown up at the moment of impact: horizontal reach and height, in px. */
const SPRAY = [[-66, 52], [-44, 74], [-21, 90], [3, 98], [24, 84], [47, 70], [70, 48]] as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Fetched and decoded the same way as the textures of the storyboard film, so it works wherever that does. */
const load = async (src: string): Promise<TexSource | null> => {
  try {
    const blob = await (await fetch(src)).blob();
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
};

/**
 * About hero. The background is the leaf photograph; the picture is the card of hands holding a betel leaf.
 * On load one droplet falls onto the card's centre, ring waves spread over the background photograph, and the drop of water
 * that grows out of the impact squares off into the card and resolves — centre first — into the picture, which is then
 * handed over to the ordinary card and floats gently.
 *
 * Two small WebGL2 layers do the water: one over the background photograph (the rings) and one around the card (the growing
 * drop). Both are removed as soon as they are finished. Without WebGL2 a CSS version runs (SVG-turbulence liquid edge); before
 * any script runs the card appears by itself after a short delay; with reduced motion it is shown at once.
 */
export function WaterReveal({ name, alt, backdrop }: { name: string; alt: string; backdrop: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const hero = el.closest("header") as HTMLElement | null;
    const bg = hero?.querySelector<HTMLElement>(".hero__bg") ?? null;
    const photo = el.querySelector<HTMLElement>(".hero-card__photo");
    const reveal = el.querySelector<HTMLElement>(".card-reveal");
    if (!hero || !bg || !photo || !reveal) { el.classList.add("is-done"); return; }

    let disposed = false;
    const undo: Array<() => void> = [];
    const mountedAt = performance.now();
    // On a page turn let the 3D transition finish first; on first load start straight away.
    const navWait = mountedAt < 2500 ? 0 : 950;

    const ripCanvas = document.createElement("canvas");
    ripCanvas.className = "hero__water";
    ripCanvas.setAttribute("aria-hidden", "true");
    const discCanvas = document.createElement("canvas");
    discCanvas.className = "card-water-canvas";
    discCanvas.setAttribute("aria-hidden", "true");
    const reduced = isReduced();
    const disc = reduced ? null : createWaterLayer(discCanvas, "disc");
    const rip = reduced || !disc ? null : createWaterLayer(ripCanvas, "ripples");

    // ───────────────────────────────────────── CSS version (no WebGL2)
    const runCss = () => {
      if (reduced) { el.classList.add("is-done"); return; }
      const disp = document.getElementById("orb-disp");
      const turb = document.getElementById("orb-turb");
      let raf = 0;
      const timer = window.setTimeout(() => {
        const r = el.getBoundingClientRect();
        const top = hero.getBoundingClientRect().top;
        const fall = Math.max(180, r.top + r.height / 2 - top + 40);
        const tFall = Math.min(1.25, Math.max(0.8, 0.45 + fall / 1500));
        el.style.setProperty("--fall", `${Math.round(fall)}px`);
        el.style.setProperty("--t-fall", `${tFall.toFixed(2)}s`);
        el.classList.add("is-play");
        const t0 = performance.now();
        const hit = (T0 + tFall) * 1000;
        const step = (now: number) => {
          const t = now - t0;
          if (t >= hit) {
            const p = Math.min(1, (t - hit) / (CSS_FORM * 1000));
            const amp = 50 * Math.pow(Math.sin(Math.PI * Math.pow(p, 0.8)), 1.5);
            disp?.setAttribute("scale", amp.toFixed(1));
            turb?.setAttribute("baseFrequency", `${(0.008 + 0.004 * Math.sin(t / 260)).toFixed(4)} ${(0.011 + 0.004 * Math.cos(t / 310)).toFixed(4)}`);
            if (p >= 1) { disp?.setAttribute("scale", "0"); el.classList.add("is-done"); return; }
          }
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      }, navWait);
      undo.push(() => { clearTimeout(timer); cancelAnimationFrame(raf); });
    };

    // ───────────────────────────────────────── WebGL2 water
    const runGl = (discL: WaterLayer, ripL: WaterLayer | null) => {
      el.classList.add("is-gl");
      bg.appendChild(ripCanvas);
      el.appendChild(discCanvas);
      const live = { disc: discL as WaterLayer | null, rip: ripL };
      const dims = { w: 0, h: 0 };
      const geo = { cx: 0, cy: 0, r: 100, w: 0, h: 0, u: 1, m: 72 };
      let scaleMul = 1;
      let raf = 0, playAt = -1, hit = 0, finished = false, visible = true, handed = false;
      let prev = 0, dtSum = 0, dtN = 0;
      let dropFall = 0, dropT = 1;
      const drop = el.querySelector<SVGElement>(".orb-drop");
      const sprays = Array.from(el.querySelectorAll<HTMLElement>(".orb-spray"));

      const dprOf = (cap: number) => Math.min(window.devicePixelRatio || 1, cap);
      const apply = () => {
        // the page is drawn in rem, so on a big screen one design pixel is more than one css pixel
        geo.u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
        geo.m = -parseFloat(getComputedStyle(discCanvas).left) || 72 * geo.u;   // the canvas reaches this far beyond the card (set in the style sheet)
        const w = bg.clientWidth, h = bg.clientHeight;
        if (live.rip && w && h) {
          dims.w = w; dims.h = h;
          live.rip.resize(w, h, Math.max(0.5, Math.min(dprOf(1.5), Math.sqrt(2.2e6 / (w * h))) * scaleMul));
        }
        const cw = el.clientWidth, ch = el.clientHeight;
        if (live.disc && cw && ch) {
          geo.w = cw; geo.h = ch;
          live.disc.resize(cw + 2 * geo.m, ch + 2 * geo.m, dprOf(2));
        }
      };
      const release = (which: "disc" | "rip") => {
        const l = live[which];
        if (!l) return;
        live[which] = null;
        l.dispose();
        (which === "disc" ? discCanvas : ripCanvas).remove();
      };
      const settle = () => {
        finished = true;
        release("disc"); release("rip");
        el.classList.remove("is-handoff");
        el.classList.add("is-done");
        if (drop) { drop.style.opacity = ""; drop.style.transform = ""; }
        sprays.forEach((d) => { d.style.opacity = ""; d.style.translate = ""; d.style.scale = ""; });
      };
      // The droplet and its spray are driven by the same clock as the water, so they meet it exactly at the moment of impact.
      const animateFx = (ts: number) => {
        if (drop) {
          const f = (ts - T0) / dropT;
          if (f <= 0 || f >= 1) {
            if (drop.style.opacity !== "0") drop.style.opacity = "0";
          } else if (f < 0.91) {
            const k = f / 0.91;
            drop.style.opacity = "1";
            drop.style.transform = `translateY(${(-dropFall * (1 - Math.pow(k, 2.3))).toFixed(1)}px) scale(${(0.88 + 0.06 * k).toFixed(3)}, ${(1.18 + 0.14 * k).toFixed(3)})`;
          } else {
            const k = (f - 0.91) / 0.09;
            drop.style.opacity = (1 - k).toFixed(3);
            drop.style.transform = `translateY(0px) scale(${(0.94 + 0.96 * k).toFixed(3)}, ${(1.32 - 1.12 * k).toFixed(3)})`;
          }
        }
        const s = (ts - hit) / 0.95;
        sprays.forEach((d, i) => {
          if (s <= 0 || s >= 1) { if (d.style.opacity !== "0") d.style.opacity = "0"; return; }
          const [dx, h] = SPRAY[i] ?? [0, 60];
          let x: number, y: number, sc: number, op: number;
          if (s < 0.42) {
            const u = s / 0.42;
            x = dx * 0.62 * u * geo.u; y = -h * geo.u * (1 - Math.pow(1 - u, 2)); sc = 0.5 + 0.5 * u; op = Math.min(1, s / 0.08);
          } else {
            const v = (s - 0.42) / 0.58;
            x = dx * geo.u * (0.62 + 0.38 * v); y = (-h + h * 1.3 * v * v) * geo.u; sc = 1 - 0.3 * v; op = 1 - v;
          }
          d.style.opacity = op.toFixed(3);
          d.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
          d.style.scale = sc.toFixed(3);
        });
      };
      // where the card's centre lies on the background canvas (the backdrop is scaled and shifted by the parallax)
      const placeRipples = () => {
        const cr = ripCanvas.getBoundingClientRect();
        const rr = el.getBoundingClientRect();
        if (!cr.width || !rr.width) return false;
        const k = dims.w / cr.width;
        geo.cx = (rr.left + rr.width / 2 - cr.left) * k;
        geo.cy = (rr.top + rr.height / 2 - cr.top) * k;
        geo.r = (rr.width / 2) * k;
        return true;
      };

      const tick = (now: number) => {
        raf = 0;
        if (disposed || finished) return;
        if (isReduced()) { settle(); return; }
        if (playAt < 0) return;                           // nothing to draw before the droplet is released
        const uT = (now - playAt) / 1000 - hit;
        // a slow machine gets a smaller canvas rather than a stuttering one
        if (prev && playAt >= 0 && live.rip && document.documentElement.dataset.waterHq !== "1" && now - prev < 250) {
          dtSum += now - prev; dtN++;
          if (dtN >= 24) { if (dtSum / dtN > 30 && scaleMul > 0.55) { scaleMul *= 0.72; apply(); } dtSum = 0; dtN = 0; }
        }
        prev = now;
        const form = clamp01(uT / FORM);
        const hand = clamp01((uT - FORM) / LAND);
        if (live.rip && placeRipples()) {
          live.rip.draw({ cx: geo.cx, cy: geo.cy, r: geo.r, t: uT, form, hand, hx: 1, hy: 1, rad: 0, u: geo.u });
          if (uT > RIPPLES_END) release("rip");
        }
        if (live.disc) {
          const cx = geo.w / 2 + geo.m, cy = geo.h / 2 + geo.m;
          live.disc.draw({ cx, cy, r: geo.w / 2, t: uT, form, hand, hx: geo.w / 2, hy: geo.h / 2, rad: RADIUS * geo.u, u: geo.u });
        }
        animateFx((now - playAt) / 1000);
        if (hand > 0 && !handed) { handed = true; el.classList.add("is-handoff"); }   // the real card appears underneath the water
        if (hand >= 1) { release("disc"); el.classList.remove("is-handoff"); el.classList.add("is-done"); }
        if (hand >= 1 && !live.rip) { settle(); return; }
        schedule();
      };
      const schedule = () => { if (!raf && !disposed && !finished && visible && !document.hidden) raf = requestAnimationFrame(tick); };

      const start = () => {
        const r = el.getBoundingClientRect();
        const top = hero.getBoundingClientRect().top;
        const fall = Math.max(180, r.top + r.height / 2 - top + 40);
        const tFall = Math.min(1.25, Math.max(0.8, 0.45 + fall / 1500));
        dropFall = fall; dropT = tFall;
        hit = T0 + 0.91 * tFall;                          // the drop touches the water at 91 % of its fall
        playAt = performance.now();
        schedule();
      };

      const ro = new ResizeObserver(() => { apply(); schedule(); });
      ro.observe(bg); ro.observe(el);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) schedule(); });
      io.observe(hero);
      const onVis = () => schedule();
      document.addEventListener("visibilitychange", onVis);
      const mo = new MutationObserver(() => schedule());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
      // a context the browser took away (not one we released ourselves): drop that layer; without the drop layer show the card at once
      const lost = (which: "disc" | "rip") => (e: Event) => { if (!live[which]) return; e.preventDefault(); release(which); if (which === "disc") settle(); };
      const onDiscLost = lost("disc"), onRipLost = lost("rip");
      discCanvas.addEventListener("webglcontextlost", onDiscLost);
      ripCanvas.addEventListener("webglcontextlost", onRipLost);
      undo.push(() => {
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        discCanvas.removeEventListener("webglcontextlost", onDiscLost);
        ripCanvas.removeEventListener("webglcontextlost", onRipLost);
        release("disc"); release("rip");
      });

      // the background photograph in the smallest size that is still sharp on this screen
      const dpr = dprOf(1.5);
      const need = Math.max(bg.clientWidth, (bg.clientHeight * 16) / 9) * dpr;
      const bgW = need > 1500 ? 2400 : need > 880 ? 1600 : 900;
      const cardNeed = el.clientWidth * dprOf(2) * 1.75;
      const cardW = cardNeed > 1280 ? 1920 : 1280;
      Promise.race([
        Promise.all([load(asset(`img/${name}-${cardW}.webp`)), ripL ? load(asset(`img/${backdrop}-${bgW}.webp`)) : Promise.resolve(null)]),
        new Promise<[null, null]>((res) => setTimeout(() => res([null, null]), 3500)),
      ]).then(([picture, back]) => {
        if (disposed) return;
        if (!picture) { settle(); return; }
        live.disc?.setTexture(picture);
        if (back) live.rip?.setTexture(back); else release("rip");
        apply();
        if (isReduced()) { settle(); return; }
        const left = Math.max(0, navWait - (performance.now() - mountedAt));
        const timer = window.setTimeout(() => { if (!disposed && !isReduced()) start(); }, left);
        undo.push(() => clearTimeout(timer));
      });
    };

    if (disc) runGl(disc, rip); else runCss();
    return () => { disposed = true; undo.forEach((f) => f()); discCanvas.remove(); ripCanvas.remove(); };
  }, [name, backdrop]);

  return (
    <div className="hero-card" ref={root}>
      <svg className="orb-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="orb-liquid" x="-18%" y="-18%" width="136%" height="136%" colorInterpolationFilters="sRGB">
            <feTurbulence id="orb-turb" type="fractalNoise" baseFrequency="0.008 0.011" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap id="orb-disp" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <radialGradient id="orb-dropg" cx="38%" cy="64%" r="72%">
            <stop offset="0" stopColor="#ecfbf8" stopOpacity="0.96" />
            <stop offset="0.55" stopColor="#a4ded8" stopOpacity="0.92" />
            <stop offset="1" stopColor="#2f8e9a" stopOpacity="0.96" />
          </radialGradient>
        </defs>
      </svg>

      <Tilt className="hero-photo hero-card__photo" max={6}>
        <div className="card-liquid">
          <div className="card-reveal">
            <Img name={name} alt={alt} eager sizes="(max-width: 900px) 70vw, 34vw" className="card-img" />
            <span className="card-water" aria-hidden="true" />
          </div>
        </div>
      </Tilt>

      <div className="orb-fx" aria-hidden="true">
        <span className="orb-ripple" style={{ ["--d" as string]: "0s" }} />
        <span className="orb-ripple" style={{ ["--d" as string]: "0.24s" }} />
        <span className="orb-ripple" style={{ ["--d" as string]: "0.5s" }} />
        {SPRAY.map(([dx, h], i) => <i key={i} className="orb-spray" style={{ ["--dx" as string]: `${dx}px`, ["--h" as string]: `${h}px` }} />)}
        <svg className="orb-drop" viewBox="0 0 40 52" width="34" height="44" focusable="false">
          <path d="M20 1C20 1 36 22 36 33a16 16 0 0 1-32 0C4 22 20 1 20 1Z" fill="url(#orb-dropg)" />
          <ellipse cx="13.5" cy="33" rx="3" ry="6.5" fill="#fff" opacity="0.78" transform="rotate(12 13.5 33)" />
        </svg>
      </div>
    </div>
  );
}
