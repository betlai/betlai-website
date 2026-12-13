import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { COMPANY, SITE, SOCIAL_LINKS } from "../config";
import { ContactForm } from "./ContactForm";
import { Icon } from "./ui";

interface Ctx { open: () => void }
const ContactCtx = createContext<Ctx>({ open: () => {} });
/** Opens the global "Contact us" enquiry dialog from anywhere (header, footer, pages). */
export const useContact = () => useContext(ContactCtx);

/** Keeps `html.dialog-open` in step with any open modal: it locks page scroll and restores the native cursor. */
export function useDialogState(ref: React.RefObject<HTMLDialogElement | null>, onClosed: () => void) {
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const on = () => { document.documentElement.classList.remove("dialog-open"); onClosed(); };
    d.addEventListener("close", on);
    return () => d.removeEventListener("close", on);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function openModal(d: HTMLDialogElement | null) {
  if (!d || d.open) return;
  document.documentElement.classList.add("dialog-open");
  try { d.showModal(); } catch { d.setAttribute("open", ""); }
}

export function ContactProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setShown(true);
  }, []);

  useDialogState(ref, () => { setShown(false); opener.current?.focus?.(); });
  useEffect(() => { if (shown) openModal(ref.current); }, [shown]);

  const close = () => ref.current?.close();
  const instagram = SOCIAL_LINKS.find((s) => s.id === "instagram");

  return (
    <ContactCtx.Provider value={{ open }}>
      {children}
      <dialog
        ref={ref}
        className="modal contact-dialog"
        aria-labelledby="contact-dialog-title"
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        {shown && (
          <div className="modal__panel">
            <button type="button" className="modal__close" onClick={close} aria-label="Close enquiry form">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <div className="contact-dialog__grid">
              <aside className="contact-dialog__info">
                <p className="eyebrow eyebrow--lime">Contact us</p>
                <h2 id="contact-dialog-title">Let’s grow together.</h2>
                <p className="contact-dialog__lead">Business enquiries, distributor and wholesale partnerships, farmers and suppliers, and customers are all welcome.</p>
                <ul className="contact-dialog__list">
                  <li><Icon name="phone" /><span><small>Phone</small><a href={SITE.phoneHref}>{SITE.phone}</a></span></li>
                  <li><Icon name="mail" /><span><small>Email</small><a href={`mailto:${SITE.email}`}>{SITE.email}</a></span></li>
                  <li><Icon name="pin" /><span><small>Registered office</small>{COMPANY.address}</span></li>
                </ul>
                {instagram && (
                  <a className="contact-dialog__ig" href={instagram.href} target="_blank" rel="noopener noreferrer">
                    <InstagramIcon /> <span>Follow on Instagram</span>
                  </a>
                )}
              </aside>
              <div className="contact-dialog__form">
                <ContactForm />
              </div>
            </div>
          </div>
        )}
      </dialog>
    </ContactCtx.Provider>
  );
}

/** Facebook "f" glyph. */
export function FacebookIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />
    </svg>
  );
}

/** X (Twitter) glyph. */
export function XIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/** YouTube play-button glyph. */
export function YouTubeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

/** Threads "@" glyph. */
export function ThreadsIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
    </svg>
  );
}

/** Instagram glyph (rounded camera outline, lens and flash dot). */
export function InstagramIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </svg>
  );
}

/** LinkedIn "in" glyph. */
export function LinkedInIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
