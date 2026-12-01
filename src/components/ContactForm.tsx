import { useId, useRef, useState, type FormEvent } from "react";
import { FORM_ENDPOINT, SITE } from "../config";
import { Icon } from "./ui";

type Kind = "business" | "distributor";

interface Values {
  kind: Kind; name: string; email: string; phone: string; organisation: string; topic: string; territory: string; businessType: string; message: string; consent: boolean; website: string;
}
type Errors = Partial<Record<keyof Values, string>>;

const TOPICS = ["Business enquiry", "Investor / strategic partner", "Farmer or leaf supplier", "Manufacturing partner", "Retail / e-commerce listing", "Customer support", "Media / other"];
const BUSINESS_TYPES = ["Distributor", "Wholesaler", "Retailer / store group", "E-commerce / quick commerce", "Exporter / importer", "Other"];

const empty: Values = { kind: "business", name: "", email: "", phone: "", organisation: "", topic: TOPICS[0], territory: "", businessType: BUSINESS_TYPES[0], message: "", consent: false, website: "" };

function validate(v: Values): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "Please enter a valid email address, e.g. name@company.com.";
  const digits = v.phone.replace(/[^\d]/g, "");
  if (v.phone.trim() && (digits.length < 8 || digits.length > 15)) e.phone = "Please enter a valid phone number (8–15 digits) or leave it blank.";
  if (v.kind === "distributor") {
    if (v.organisation.trim().length < 2) e.organisation = "Please add your company or firm name.";
  }
  if (v.message.trim().length < 15) e.message = "Please write a few words about your enquiry (at least 15 characters).";
  if (v.message.length > 2000) e.message = "Please keep your message under 2000 characters.";
  if (!v.consent) e.consent = "Please confirm that BETLAI may contact you about this enquiry.";
  return e;
}

/** Sanitize input strings to strip CRLF / header injection characters for mailto links. */
const clean = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim();

function formatMessageLines(v: Values): string[] {
  const lines: string[] = [`Name: ${clean(v.name)}`, `Email: ${clean(v.email)}`];
  if (v.phone.trim()) lines.push(`Phone: ${clean(v.phone)}`);
  if (v.organisation.trim()) lines.push(`Organisation: ${clean(v.organisation)}`);
  if (v.kind === "distributor") lines.push(`Territory: ${clean(v.territory)}`, `Business type: ${clean(v.businessType)}`);
  lines.push("", v.message.trim());
  return lines;
}

function toMailto(v: Values) {
  const subject = `${v.kind === "distributor" ? "Distributor / wholesale enquiry" : clean(v.topic)} — ${clean(v.name)}`;
  const lines = formatMessageLines(v);
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

type Status = { s: "idle" } | { s: "sending" } | { s: "sent" } | { s: "nobackend"; mailto: string; text: string } | { s: "error"; mailto: string; msg: string; text: string };

export function ContactForm() {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [v, setV] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<Status>({ s: "idle" });
  const [copied, setCopied] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const statusBox = useRef<HTMLDivElement>(null);
  const lastSubmitRef = useRef(0);

  const onKindChange = (k: Kind) => {
    setV((prev) => ({ ...prev, kind: k }));
    if (!submitted) {
      setErrors({});
      setTouched({});
    } else {
      setErrors(validate({ ...v, kind: k }));
    }
  };

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    const next = { ...v, [k]: val };
    setV(next);
    if (submitted || touched[k]) setErrors(validate(next));
  };
  const blur = (k: keyof Values) => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validate(v));
  };
  const show = (k: keyof Values) => ((submitted || touched[k]) ? errors[k] : undefined);

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (status.s === "sending") return;

    // Rate-limit rapid successive clicks
    const now = Date.now();
    if (now - lastSubmitRef.current < 1500) return;
    lastSubmitRef.current = now;

    setSubmitted(true);
    const e = validate(v);
    setErrors(e);
    setTouched({ name: true, email: true, phone: true, organisation: true, territory: true, message: true, consent: true });
    if (Object.keys(e).length) {
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    if (v.website) { setStatus({ s: "sent" }); setSubmitted(false); return; } // honeypot: silently drop bots

    const textPayload = formatMessageLines(v).join("\n");
    if (!FORM_ENDPOINT) {
      if (typeof window !== "undefined" && window.trackEvent) {
        window.trackEvent("generate_lead", { method: "form_offline", type: v.kind });
      }
      setStatus({ s: "nobackend", mailto: toMailto(v), text: textPayload });
      requestAnimationFrame(() => statusBox.current?.focus());
      return;
    }

    setStatus({ s: "sending" });
    try {
      const { website: _hp, consent: _c, ...payload } = v;
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...payload, source: "betlai-website" }),
      });
      if (!res.ok) throw new Error(`Server replied ${res.status}`);
      if (typeof window !== "undefined" && window.trackEvent) {
        window.trackEvent("generate_lead", { method: "form_api", type: v.kind });
      }
      setStatus({ s: "sent" });
      setSubmitted(false);
      setV(empty); setTouched({}); setErrors({});
    } catch (err) {
      setStatus({ s: "error", mailto: toMailto(v), msg: err instanceof Error ? err.message : "Network error", text: textPayload });
    }
    requestAnimationFrame(() => statusBox.current?.focus());
  }

  const copyText = (t: string) => {
    if (typeof window !== "undefined" && window.trackEvent) {
      window.trackEvent("contact_click", { method: "copy_details" });
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(t).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      });
    }
  };

  const errList = Object.entries(errors) as [keyof Values, string][];
  const field = (k: keyof Values) => ({
    id: id(k as string),
    "aria-invalid": show(k) ? true : undefined,
    "aria-describedby": show(k) ? `${id(k as string)}-err` : undefined,
    onBlur: () => blur(k),
  });
  const Err = ({ k }: { k: keyof Values }) => (show(k) ? <p className="field__err" id={`${id(k as string)}-err`}>{show(k)}</p> : null);

  if (status.s === "sent") {
    return (
      <div className="form-status form-status--ok" ref={statusBox} tabIndex={-1} role="status">
        <Icon name="check" className="form-status__icon" />
        <h3>Thank you — your enquiry has been sent.</h3>
        <p>The BETLAI team will get back to you at the email address you provided.</p>
        <button className="btn btn--dark" type="button" onClick={() => { setStatus({ s: "idle" }); setSubmitted(false); setErrors({}); setTouched({}); setV(empty); }}><span>Send another enquiry</span></button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate aria-describedby={id("intro")}>
      <p id={id("intro")} className="form__intro">Fields marked <span aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required.</p>

      <fieldset className="seg" aria-label="Type of enquiry">
        <legend className="sr-only">Type of enquiry</legend>
        {([["business", "Business enquiry"], ["distributor", "Distributor / wholesale"]] as [Kind, string][]).map(([k, l]) => (
          <label key={k} className={`seg__opt ${v.kind === k ? "is-on" : ""}`}>
            <input type="radio" name="kind" value={k} checked={v.kind === k} onChange={() => onKindChange(k)} />
            <span>{l}</span>
          </label>
        ))}
      </fieldset>

      {submitted && errList.length > 0 && (status.s === "idle" || status.s === "nobackend") && (
        <div className="form__summary" ref={summary} tabIndex={-1} role="alert">
          <strong>Please fix {errList.length === 1 ? "this field" : `these ${errList.length} fields`}:</strong>
          <ul>{errList.map(([k, m]) => (<li key={k}><a href={`#${id(k as string)}`} onClick={(e) => { e.preventDefault(); document.getElementById(id(k as string))?.focus(); }}>{m}</a></li>))}</ul>
        </div>
      )}

      <div className="form__grid">
        <div className={`field ${show("name") ? "has-err" : ""}`}>
          <label htmlFor={id("name")}>Full name <span aria-hidden="true">*</span></label>
          <input {...field("name")} type="text" name="name" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} required />
          <Err k="name" />
        </div>
        <div className={`field ${show("email") ? "has-err" : ""}`}>
          <label htmlFor={id("email")}>Email <span aria-hidden="true">*</span></label>
          <input {...field("email")} type="email" name="email" autoComplete="email" inputMode="email" value={v.email} onChange={(e) => set("email", e.target.value)} required />
          <Err k="email" />
        </div>
        <div className={`field ${show("phone") ? "has-err" : ""}`}>
          <label htmlFor={id("phone")}>Phone / WhatsApp</label>
          <input {...field("phone")} type="tel" name="phone" autoComplete="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
          <Err k="phone" />
        </div>
        <div className={`field ${show("organisation") ? "has-err" : ""}`}>
          <label htmlFor={id("organisation")}>{v.kind === "distributor" ? <>Company / firm <span aria-hidden="true">*</span></> : "Organisation"}</label>
          <input {...field("organisation")} type="text" name="organisation" autoComplete="organization" value={v.organisation} onChange={(e) => set("organisation", e.target.value)} />
          <Err k="organisation" />
        </div>

        {v.kind === "business" ? (
          <div className="field field--wide">
            <label htmlFor={id("topic")}>Enquiry about</label>
            <select id={id("topic")} name="topic" value={v.topic} onChange={(e) => set("topic", e.target.value)}>
              {TOPICS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        ) : (
          <>
            <div className={`field ${show("territory") ? "has-err" : ""}`}>
              <label htmlFor={id("territory")}>Territory you cover</label>
              <input {...field("territory")} type="text" name="territory" placeholder="City, district or state" value={v.territory} onChange={(e) => set("territory", e.target.value)} />
              <Err k="territory" />
            </div>
            <div className="field">
              <label htmlFor={id("businessType")}>Business type</label>
              <select id={id("businessType")} name="businessType" value={v.businessType} onChange={(e) => set("businessType", e.target.value)}>
                {BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </>
        )}

        <div className={`field field--wide ${show("message") ? "has-err" : ""}`}>
          <label htmlFor={id("message")}>Your message <span aria-hidden="true">*</span></label>
          <textarea {...field("message")} name="message" rows={6} maxLength={2100} value={v.message} onChange={(e) => set("message", e.target.value)} required
            placeholder={v.kind === "distributor" ? "Tell us about your network, the channels you serve and what you would like to carry." : "How can we help?"} />
          <div className="field__meta"><Err k="message" /><span className="field__count" aria-hidden="true">{v.message.length} / 2000</span></div>
        </div>

        {/* honeypot – real visitors never see or fill this */}
        <div className="hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} /></label></div>

        <div className={`field field--wide field--check ${show("consent") ? "has-err" : ""}`}>
          <label className="check">
            <input {...field("consent")} type="checkbox" checked={v.consent} onChange={(e) => set("consent", e.target.checked)} />
            <span>
              I agree that BETLAI PRIVATE LIMITED may contact me about this enquiry as described in the{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", color: "inherit" }}>Privacy Policy</a>. <span aria-hidden="true">*</span>
            </span>
          </label>
          <Err k="consent" />
        </div>
      </div>

      {(status.s === "nobackend" || status.s === "error") && (
        <div className="form-status form-status--warn" ref={statusBox} tabIndex={-1} role="alert">
          {status.s === "nobackend" ? (
            <>
              <h3>Almost there — your message has not been sent yet.</h3>
              <p>This form is not yet connected to a direct backend API, so your message is ready on your device. Please send it using your email application or copy the details below, or reach us at <a href={SITE.phoneHref}>{SITE.phone}</a>.</p>
              <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", marginTop: "1rem" }}>
                <a className="btn btn--dark" href={status.mailto} onClick={() => window.trackEvent?.("contact_click", { method: "mailto_fallback" })}><span>Open in Email App</span></a>
                <button type="button" className="btn btn--ghost" onClick={() => copyText(status.text)}>
                  <span>{copied ? "Copied to clipboard!" : "Copy message details"}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <h3>We could not send your enquiry.</h3>
              <p>The form service did not accept it ({status.msg}). Please try sending it via your email application:</p>
              <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", marginTop: "1rem" }}>
                <a className="btn btn--dark" href={status.mailto} onClick={() => window.trackEvent?.("contact_click", { method: "mailto_fallback" })}><span>Open in Email App</span></a>
                <button type="button" className="btn btn--ghost" onClick={() => copyText(status.text)}>
                  <span>{copied ? "Copied to clipboard!" : "Copy message details"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="form__actions">
        <button className="btn btn--primary" type="submit" disabled={status.s === "sending"}>
          <span>{status.s === "sending" ? "Sending…" : "Send enquiry"}</span>
          <svg className="btn__arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <p className="form__fine">Your details are used strictly to reply to your enquiry in accordance with our Privacy Policy.</p>
      </div>
    </form>
  );
}
