import { type CSSProperties, type ElementType, type ReactNode, type PointerEvent as RPointerEvent } from "react";
import manifest from "../image-manifest.json";
import { asset, cssAsset } from "../config";
import { useCountUp, useHeroFx, useInView, useTilt } from "../hooks";
import { Link } from "../router";
import { CHAPTER_TOTAL } from "../routes";

type CSSVars = CSSProperties & Record<`--${string}`, string | number | undefined>;

// ───────────────────────────────────────────────────────────── images & icons
const M = manifest as Record<string, { w: number; h: number; widths: number[] }>;

export function Img({
  name, alt, sizes = "100vw", className, eager, style, fetchPriority,
}: { name: string; alt: string; sizes?: string; className?: string; eager?: boolean; style?: CSSProperties; fetchPriority?: "high" | "low" | "auto" }) {
  const m = M[name];
  if (!m) throw new Error(`Unknown image "${name}"`);
  const pick = [...m.widths].reverse().find((w) => w <= 1600) ?? m.widths[m.widths.length - 1];
  return (
    <img
      src={asset(`img/${name}-${pick}.webp`)}
      srcSet={m.widths.map((w) => `${asset(`img/${name}-${w}.webp`)} ${w}w`).join(", ")}
      sizes={sizes}
      width={m.w}
      height={m.h}
      alt={alt}
      className={className}
      style={style}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={fetchPriority}
    />
  );
}

export const imgRatio = (name: string) => `${M[name].w} / ${M[name].h}`;

/** The deck's own icon set, tinted with currentColor via CSS mask. */
export function Icon({ name, className = "", label }: { name: string; className?: string; label?: string }) {
  const style: CSSVars = { "--icon": `url(${cssAsset(`icons/${name}.png`)})` };
  return <span className={`icon ${className}`} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** Registered-trademark mark shown beside the BETLAI logo. Drawn as SVG so it stays crisp and the same size in every font and browser. */
export function RegMark({ className = "" }: { className?: string }) {
  return (
    <svg className={`reg-mark ${className}`} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8.7" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path fill="currentColor" fillRule="evenodd" d="M7 15V5h3.7c1.9 0 3 1.1 3 2.7 0 1.3-.7 2.2-1.9 2.6L14.1 15h-1.8l-2-4.1H8.6V15H7zm1.6-5.6h2c.9 0 1.5-.5 1.5-1.3s-.6-1.3-1.5-1.3h-2v2.6z" />
    </svg>
  );
}

// ───────────────────────────────────────────────────────────── text primitives
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`eyebrow ${className}`}>{children}</p>;
}

/** Small neutral label (e.g. a product category). */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag tag--label">{children}</span>;
}

export function SectionHead({
  eyebrow, title, lead, align = "left", className = "", id, as: H = "h2",
}: { eyebrow?: string; title: ReactNode; lead?: ReactNode; align?: "left" | "center"; className?: string; id?: string; as?: "h1" | "h2" }) {
  return (
    <Reveal className={`section-head section-head--${align} ${className}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <H id={id}>{title}</H>
      {lead && <p className="lead">{lead}</p>}
    </Reveal>
  );
}

export function Section({
  tone = "cream", className = "", children, id, labelledBy,
}: { tone?: "cream" | "white" | "sand" | "forest" | "deep"; className?: string; children: ReactNode; id?: string; labelledBy?: string }) {
  return (
    <section id={id} className={`section section--${tone} ${className}`} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}

// ───────────────────────────────────────────────────────────── scroll reveal
export function Reveal({
  as, children, className = "", delay = 0, variant = "up", style,
}: { as?: ElementType; children: ReactNode; className?: string; delay?: number; variant?: "up" | "scale" | "left" | "right" | "fade" | "clip"; style?: CSSProperties }) {
  const Tag = (as ?? "div") as ElementType;
  const [ref, on] = useInView<HTMLElement>();
  const s: CSSVars = { "--d": `${delay}ms`, ...style };
  return (
    <Tag ref={ref} className={`reveal reveal--${variant} ${on ? "is-in" : ""} ${className}`} style={s}>
      {variant === "clip" ? <span className="reveal__clip">{children}</span> : children}
    </Tag>
  );
}

// ───────────────────────────────────────────────────────────── buttons
export function Button({
  to, href, children, variant = "primary", icon = "arrow", onClick, type, external,
}: {
  to?: string; href?: string; children: ReactNode; variant?: "primary" | "ghost" | "dark" | "light"; icon?: "arrow" | "none";
  onClick?: () => void; type?: "button" | "submit"; external?: boolean;
}) {
  const cls = `btn btn--${variant}`;
  const inner = (
    <>
      <span>{children}</span>
      {icon === "arrow" && (
        <svg className="btn__arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M3 10h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </>
  );
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (href) return <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inner}</a>;
  return <button type={type ?? "button"} className={cls} onClick={onClick}>{inner}</button>;
}

// ───────────────────────────────────────────────────────────── 3D tilt surface
export function Tilt({
  children, className = "", max = 9, as, style, glare = true,
}: { children: ReactNode; className?: string; max?: number; as?: ElementType; style?: CSSProperties; glare?: boolean }) {
  const t = useTilt<HTMLElement>(max);
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      ref={t.ref}
      className={`tilt ${glare ? "tilt--glare" : ""} ${className}`}
      style={style}
      onPointerMove={(e: RPointerEvent<HTMLElement>) => t.onPointerMove(e)}
      onPointerLeave={t.onPointerLeave}
      onBlur={t.onBlur}
    >
      <div className="tilt__body">{children}</div>
    </Tag>
  );
}

// ───────────────────────────────────────────────────────────── counters
export function Counter({ to, suffix = "", prefix = "", label, note }: { to: number; suffix?: string; prefix?: string; label: string; note?: string }) {
  const [ref, on] = useInView<HTMLDivElement>({ threshold: 0.4 });
  const v = useCountUp(to, on);
  return (
    <div ref={ref} className="counter">
      <p className="counter__num" aria-label={`${prefix}${to}${suffix}`}>
        <span aria-hidden="true">{prefix}{v}{suffix}</span>
      </p>
      <p className="counter__label">{label}</p>
      {note && <p className="counter__note">{note}</p>}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── 3D hero leaf cluster (real photographic leaf, folded along its midrib)
const LEAF_RATIO = `${M["leaf-cutout"].w} / ${M["leaf-cutout"].h}`;
interface LeafDef { x: number; y: number; s: string; depth: number; rz: number; flip?: boolean; dur: number; delay: number; blur: number; op: number }
const LEAVES: LeafDef[] = [
  { x: 71, y: 54, s: "clamp(190px, 27vw, 430px)", depth: 0.5, rz: 12, dur: 15, delay: -3, blur: 0, op: 1 },
  { x: 91, y: 17, s: "clamp(110px, 13vw, 210px)", depth: 0.25, rz: -26, flip: true, dur: 12, delay: -7, blur: 1.6, op: 0.85 },
  { x: 49, y: 90, s: "clamp(120px, 15vw, 250px)", depth: 0.8, rz: 34, flip: true, dur: 17, delay: -5, blur: 4.5, op: 0.9 },
  { x: 95, y: 86, s: "clamp(150px, 20vw, 330px)", depth: 1, rz: -18, dur: 19, delay: -9, blur: 7, op: 0.8 },
  { x: 58, y: 9, s: "clamp(70px, 8vw, 130px)", depth: 0.15, rz: 48, dur: 11, delay: -2, blur: 2.4, op: 0.55 },
];

export function LeafCluster({ className = "" }: { className?: string }) {
  return (
    <div className={`leaves ${className}`} aria-hidden="true">
      {LEAVES.map((l, i) => {
        const style: CSSVars = {
          "--x": `${l.x}%`, "--y": `${l.y}%`, "--s": l.s, "--depth": l.depth, "--rz": `${l.rz}deg`,
          "--dur": `${l.dur}s`, "--delay": `${l.delay}s`, "--blur": `${l.blur}px`, "--op": l.op, "--ratio": LEAF_RATIO,
        };
        const src = l.flip ? "leaf-cutout-flip" : "leaf-cutout";
        return (
          <div className="leaf" style={style} key={i}>
            <div className="leaf__sway">
              <div className="leaf__fold">
                <div className="leaf__pane leaf__pane--l"><Img name={src} alt="" sizes="(max-width: 700px) 40vw, 30vw" className="leaf__img" eager={i === 0} fetchPriority={i === 0 ? "high" : undefined} /></div>
                <div className="leaf__pane leaf__pane--r"><Img name={src} alt="" sizes="(max-width: 700px) 40vw, 30vw" className="leaf__img" eager={i === 0} fetchPriority={i === 0 ? "high" : undefined} /></div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ───────────────────────────────────────────────────────────── page hero (pages 2–6)
export function PageHero({
  chapter, bg, eyebrow, title, sub, lead, actions, visual, leaves, tone = "forest", className = "",
}: { chapter?: number; bg?: string; eyebrow: string; title: ReactNode; sub?: ReactNode; lead?: ReactNode; actions?: ReactNode; visual?: ReactNode; leaves?: boolean; tone?: "forest"; className?: string }) {
  const fx = useHeroFx<HTMLElement>();
  return (
    <header ref={fx.ref} onPointerMove={fx.onPointerMove} className={`hero hero--page hero--${tone} ${leaves ? "hero--leaves" : ""} ${className}`}>
      <div className="hero__bg" aria-hidden="true">
        {bg && <Img name={bg} alt="" eager sizes="100vw" fetchPriority="high" />}
      </div>
      <div className="hero__veil" aria-hidden="true" />
      {leaves && <LeafCluster />}
      <div className="container hero__grid">
        <div className="hero__copy">
          {chapter !== undefined && (
            <p className="chapter-mark">
              <span>Chapter {String(chapter).padStart(2, "0")}</span>
              <span aria-hidden="true">/ {CHAPTER_TOTAL}</span>
            </p>
          )}
          <Eyebrow className="eyebrow--lime">{eyebrow}</Eyebrow>
          <h1 className="hero__title">{title}</h1>
          {sub && <p className="hero__sub">{sub}</p>}
          {lead && <p className="hero__lead">{lead}</p>}
          {actions && <div className="hero__actions">{actions}</div>}
        </div>
        {visual && <div className="hero__visual">{visual}</div>}
      </div>
      <a className="scroll-cue" href="#after-hero" onClick={(e) => { e.preventDefault(); const el = e.currentTarget.closest("header")?.nextElementSibling as HTMLElement | null; el?.scrollIntoView({ behavior: "smooth", block: "start" }); }} aria-label="Scroll to content">
        <span>Scroll</span>
        <i aria-hidden="true" />
      </a>
    </header>
  );
}
