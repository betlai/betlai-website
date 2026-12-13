import { useEffect, useRef, useState, type ReactNode } from "react";
import { asset } from "../config";
import { isReduced } from "../hooks";
import { createScene3D, type Scene3D } from "../scene3d/engine";

/* ──────────────────────────────────────────────────────────────────────────────────────────────
   The storyboard film: a real-time 3D scene (WebGL2) that the scroll bar plays.
   The ten stages sit at the storyboard's scroll percentages (the timeline is in scene3d/storyFilm.ts):

     01   0 –   5 %  empty start         02   5 –  20 %  leaves enter from every side
     03  20 –  35 %  zoom and swirl      04  35 –  50 %  converge and gather into one ball
     05  50 –  60 %  transform to candy  06  60 –  70 %  pouch appears below
     07  70 –  80 %  pouch opens         08  80 –  90 %  candy falls in
     09  90 –  95 %  pouch closes        10  95 – 100 %  final reveal

   Scroll progress p drives everything (smoothed, so scrubbing back plays the film backwards).
   The GL scene exists only while the section is within about one and a half screens of the viewport,
   so it never holds the graphics memory of a second full-screen scene while you are elsewhere.
   Browsers without WebGL2 get a still picture of the finished frame instead (the pouch, the caption and the button).
   The film is about 3.5 screens of scroll long (roughly 4 seconds at a relaxed scroll pace). No motion blur: every frame is drawn crisp.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** `lead` is the Home hero (its copy and floating leaves); `heroBg` is the hero's photo and veil. In the scroll film they are one canvas with the film:
 *  the stage is pinned from the very top of the page, the hero's backdrop sits on it and dissolves through a moving soft edge (--hs, how far the page has scrolled through the hero),
 *  while the hero's own content scrolls in normal flow above both, so nothing is cut at a section boundary. */
export function StoryScene({ lead, heroBg }: { lead: ReactNode; heroBg: ReactNode }) {
  const [mode, setMode] = useState<"gl" | "2d">("gl");
  const [live, setLive] = useState(false);
  const [gen, setGen] = useState(0);
  const root = useRef<HTMLElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const cap = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const liveRef = useRef(false);

  // --hs (0…1): how far the page has scrolled through the hero. It drives the dissolve of the hero's backdrop (see .home-hero-bg in scenes.css)
  useEffect(() => {
    const w = flow.current, ls = root.current;
    if (!w || !ls || mode !== "gl") return;
    let raf = 0;
    const upd = () => { raf = 0; w.style.setProperty("--hs", clamp01(-w.getBoundingClientRect().top / Math.max(1, ls.offsetTop)).toFixed(4)); };
    const on = () => { if (!raf) raf = requestAnimationFrame(upd); };
    upd();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [mode]);

  // the section is "live" while it is near the viewport; a finished GL context cannot be reused, so leaving bumps `gen` (a fresh canvas next time)
  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "gl") return;
    const io = new IntersectionObserver(([en]) => {
      const near = en.isIntersecting;
      if (near === liveRef.current) return;
      liveRef.current = near;
      setLive(near);
      if (!near) setGen((g) => g + 1);
    }, { rootMargin: "150% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);

  useEffect(() => {
    if (mode !== "gl" || !live) return;
    const el = root.current, canvas = cv.current;
    if (!el || !canvas) return;

    let scene: Scene3D | null = null;
    let raf = 0, active = false, ready = false, shown = false, last = 0, ps = 0, quality = 1, acc = 0, n = 0;

    const progress = () => {
      const r = el.getBoundingClientRect();
      return clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
    };
    const size = () => {
      const r = canvas.getBoundingClientRect();
      const hd = document.querySelector<HTMLElement>(".site-header");
      scene?.setSize(r.width, r.height, window.devicePixelRatio || 1, quality, hd ? Math.min(hd.getBoundingClientRect().bottom, r.height * 0.2) : 0);
    };
    const overlay = (p: number) => {
      const k = smooth(seg(p, 0.955, 0.99));
      const c = cap.current;
      if (c) { c.style.opacity = k.toFixed(3); c.style.transform = `translate3d(0, ${((1 - k) * 22).toFixed(1)}px, 0)`; }
      if (bar.current) bar.current.style.transform = `scaleY(${p.toFixed(4)})`;
      flow.current?.style.setProperty("--p", p.toFixed(4));
    };
    const paint = (p: number, now: number) => {
      scene?.draw(p, now);
      if (!shown && ready) { shown = true; canvas.dataset.on = "1"; }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!active) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
      last = now;
      ps += (progress() - ps) * (1 - Math.exp(-dt / 0.15));
      paint(ps, now / 1000);
      overlay(ps);
      // a slow machine gets a smaller picture rather than a stutter
      if (++n > 30) { acc += dt; if ((n - 30) % 45 === 0) { if (acc / 45 > 0.028 && quality > 0.5) { quality = Math.max(0.5, quality * 0.8); size(); paint(ps, now / 1000); } acc = 0; } }
      raf = requestAnimationFrame(frame);
    };
    const still = () => { size(); paint(1, 3.2); overlay(1); };
    const start = () => {
      if (!ready) return;
      if (isReduced()) { cancelAnimationFrame(raf); raf = 0; still(); return; }
      if (!raf) { last = 0; n = 0; acc = 0; ps = progress(); raf = requestAnimationFrame(frame); }
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    scene = createScene3D(canvas, {
      url: asset,
      onReady: () => { ready = true; size(); if (active) start(); else if (isReduced()) still(); },
      onLost: () => setMode("2d"),
    });
    if (!scene) { setMode("2d"); return; }
    overlay(isReduced() ? 1 : progress());

    const io = new IntersectionObserver(([en]) => { active = en.isIntersecting; if (active) { size(); start(); } else stop(); }, { rootMargin: "30% 0px" });
    io.observe(el);
    const ro = new ResizeObserver(() => { size(); if (isReduced() && ready) still(); else if (active && ready) paint(ps, performance.now() / 1000); });
    ro.observe(canvas);
    const mo = new MutationObserver(() => { if (active || isReduced()) { stop(); start(); if (!isReduced()) overlay(progress()); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => { stop(); io.disconnect(); ro.disconnect(); mo.disconnect(); scene?.dispose(); scene = null; };
  }, [mode, live, gen]);

  if (mode === "2d") {
    return (
      <div className="home-flow home-flow--still">
        <div className="home-top">
          <div className="home-hero-bg" aria-hidden="true">{heroBg}</div>
          {lead}
        </div>
        <section id="story-scene" className="ls ls--still" aria-labelledby="story-scene-title">
          <h2 id="story-scene-title" className="sr-only">Paan Mithai</h2>
          <div className="ls__sticky">
            <img className="ls__still" src={asset("scene3d/pack-520.webp")} alt="Betlai Paan Mithai pouch" width={520} height={806} decoding="async" />
            <div className="ls__captions"><p className="ls__cap" style={{ opacity: 1 }}><span>BETLAI</span>Paan Mithai</p></div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div ref={flow} className="home-flow" style={{ ["--p" as string]: 0, ["--hs" as string]: 0 }}>
      {/* the track is exactly as tall as the whole flow, so the pinned stage lets go when the film ends and scrolls away with the page */}
      <div className="home-stage" aria-hidden="true">
        <div className="ls__sticky">
          <canvas key={gen} ref={cv} className="ls__gl" />
          <div className="ls__captions">
            <p ref={cap} className="ls__cap"><span>BETLAI</span>Paan Mithai</p>
          </div>
          <div className="ls__rail"><span ref={bar} /></div>
          <p className="ls__cue">Keep scrolling</p>
          <div className="home-hero-bg">{heroBg}</div>
        </div>
      </div>
      {lead}
      <section ref={root} id="story-scene" className="ls" aria-labelledby="story-scene-title">
        <h2 id="story-scene-title" className="sr-only">Betel leaves rush in from every side, swirl together into a ball and turn into a betel candy. A Paan Mithai pouch rises, opens, catches the candy and seals. The animation is controlled by scrolling.</h2>
      </section>
    </div>
  );
}
