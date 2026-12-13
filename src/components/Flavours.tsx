import { useCallback, useEffect, useRef, useState } from "react";
import { FLAVOURS } from "../content";
import { openModal, useDialogState } from "./Contact";
import { Icon, Img, Tilt } from "./ui";

const N = FLAVOURS.length;
const wrap = (i: number) => (i + N) % N;
/** position of slide i relative to the active one: shortest way round, so the carousel loops */
const rel = (i: number, active: number) => { const d = wrap(i - active); return d === 0 ? 0 : d <= N / 2 ? (d === N / 2 ? 1 : d) : d - N; };

/** Betel Brew stage: the four flavour packs inside the leaf vortex, a flavour picker, and the detail dialog. */
export function BrewStage() {
  const [active, setActive] = useState(0);
  const [dlgOpen, setDlgOpen] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const openDialog = (i = active) => {
    setActive(i);
    opener.current = document.activeElement as HTMLElement | null;
    setDlgOpen(true);
    openModal(dlg.current);
  };
  useDialogState(dlg, () => { setDlgOpen(false); opener.current?.focus?.(); });

  const f = FLAVOURS[active];
  return (
    <div className="brew" style={{ ["--accent" as string]: f.accent, ["--tint" as string]: f.tint }}>
      <Tilt className="stage3d" max={9}>
        <span className="stage3d__disc" aria-hidden="true" />
        <span className="stage3d__ring" aria-hidden="true" />
        <span className="stage3d__shadow" aria-hidden="true" />
        <div className="stage3d__packs">
          <button type="button" className="brew__packs" onClick={() => openDialog()} aria-haspopup="dialog" aria-label={`Open details for ${f.name}`}>
            {FLAVOURS.map((fl, i) => (
              <span key={fl.id} className="brew__pack" data-pos={rel(i, active)} aria-hidden={i !== active}>
                <Img name={fl.image} alt={fl.alt} sizes="(max-width: 700px) 60vw, 320px" />
              </span>
            ))}
          </button>
        </div>
      </Tilt>

      <div className="brew__picker" role="group" aria-label="Choose a Betel Brew flavour">
        {FLAVOURS.map((fl, i) => (
          <button key={fl.id} type="button" className={`brew__chip ${i === active ? "is-on" : ""}`} aria-pressed={i === active} onClick={() => setActive(i)} style={{ ["--c" as string]: fl.accent }}>
            <i aria-hidden="true" />{fl.short}
          </button>
        ))}
      </div>
      <p className="brew__line" aria-live="polite"><strong>{f.name}</strong><span>{f.tagline}</span></p>
      <button type="button" className="btn btn--dark brew__open" onClick={() => openDialog()} aria-haspopup="dialog">
        <span>Explore the flavours</span>
        <svg className="btn__arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>

      <FlavourDialog dlg={dlg} active={active} setActive={setActive} mounted={dlgOpen} />
    </div>
  );
}

function FlavourDialog({ dlg, active, setActive, mounted }: { dlg: React.RefObject<HTMLDialogElement | null>; active: number; setActive: (i: number) => void; mounted: boolean }) {
  const f = FLAVOURS[active];
  const touch = useRef<number | null>(null);
  const go = useCallback((d: number) => setActive(wrap(active + d)), [active, setActive]);
  const close = () => dlg.current?.close();

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    d.addEventListener("keydown", onKey);
    return () => d.removeEventListener("keydown", onKey);
  }, [dlg, go]);

  return (
    <dialog
      ref={dlg}
      className="modal flv-dialog"
      aria-labelledby="flv-title"
      style={{ ["--accent" as string]: f.accent, ["--tint" as string]: f.tint }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <div className="modal__panel flv">
        <button type="button" className="modal__close" onClick={close} aria-label="Close flavour details">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>

        <div
          className="flv__media"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 44) go(dx < 0 ? 1 : -1);
          }}
        >
          <span className="flv__halo" aria-hidden="true" />
          <div className="flv__slides">
            {FLAVOURS.map((fl, i) => (
              <div key={fl.id} className="flv__slide" data-pos={rel(i, active)} aria-hidden={i !== active}>
                {(mounted || i === 0) && <Img name={fl.image} alt={fl.alt} sizes="(max-width: 800px) 70vw, 420px" />}
              </div>
            ))}
          </div>
          <button type="button" className="flv__arrow flv__arrow--prev" onClick={() => go(-1)} aria-label="Previous flavour">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M13 4 6 10l7 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className="flv__arrow flv__arrow--next" onClick={() => go(1)} aria-label="Next flavour">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m7 4 7 6-7 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        <div className="flv__body">
          <div className="flv__tabs" role="group" aria-label="Flavours">
            {FLAVOURS.map((fl, i) => (
              <button key={fl.id} type="button" className={i === active ? "is-on" : ""} aria-pressed={i === active} onClick={() => setActive(i)} style={{ ["--c" as string]: fl.accent }}>
                <i aria-hidden="true" />{fl.short}
              </button>
            ))}
          </div>

          <div className="flv__copy" key={f.id} aria-live="polite">
            <p className="eyebrow">Betel Brew · 20 tea bags · 20 g net</p>
            <h2 id="flv-title">{f.name}</h2>
            <p className="flv__tagline">{f.tagline}</p>
            <p className="flv__headline">{f.headline}</p>
            <p className="flv__desc">{f.description}</p>

            <h3>Ingredients</h3>
            <ul className="flv__chips">{f.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>

            <h3>Highlights</h3>
            <ul className="flv__list">{f.highlights.map((x) => <li key={x}><Icon name="check" />{x}</li>)}</ul>

            <h3>Taste profile</h3>
            <ul className="flv__taste">{f.taste.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
      </div>
    </dialog>
  );
}
