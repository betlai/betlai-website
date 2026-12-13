/**
 * Site-wide settings. Everything here comes from the BETLAI pitch deck (slide 16) unless noted.
 */
export const SITE = {
  legalName: "BETLAI PRIVATE LIMITED",
  brand: "Betlai",
  phone: "+91 8807506070",
  phoneHref: "tel:+918807506070",
  website: "www.betlaigroup.com",
  websiteHref: "https://www.betlaigroup.com",
  email: "betlaigroup@gmail.com",
  location: "Sivagangai, Tamil Nadu, India",
  locationShort: "Sivagangai, Tamil Nadu",
};

/** Registered address, exactly as filed. Do not reword. */
export const COMPANY = {
  address: "SF/NO.6/6D1A, Thiruppachethi South, Thiruppuvanam Taluk, Sivagangai District (630610), Tamil Nadu, India.",
  addressLines: [
    "SF/NO.6/6D1A, Thiruppachethi South,",
    "Thiruppuvanam Taluk,",
    "Sivagangai District (630610),",
    "Tamil Nadu, India.",
  ],
  gstin: "33AAOCB4200C1ZC",
  cin: "U10726TZ2026PTC037836",
};

export const FOUNDER = {
  name: "Shanthakumar Nagendran",
  role: "Founder & Managing Director",
  company: "BETLAI Private Limited",
};

/**
 * CONTACT FORM BACKEND
 * The static site has no server. To make the form deliver messages, set this to an endpoint that accepts a
 * JSON POST (e.g. your own API route, Formspree, Getform, a Google Apps Script web-app URL, …).
 * While this is empty the form validates, then clearly tells the visitor that no backend is connected and
 * offers a "send by email" fallback instead of pretending the message was sent.
 */
export const FORM_ENDPOINT: string = "https://betlai-admin.betlaigroup.workers.dev/api/contact";

/** Social links – only the profiles BETLAI has provided are shown. */
export const SOCIAL_LINKS: { id: "instagram" | "facebook" | "linkedin" | "x" | "youtube" | "threads"; label: string; href: string }[] = [
  { id: "instagram", label: "BETLAI on Instagram", href: "https://www.instagram.com/betlaigroup?bqrl=dXN4bjkyM3B0ZHNk" },
  { id: "facebook", label: "BETLAI on Facebook", href: "https://www.facebook.com/share/1H12CQqBQk/?mibextid=wwXIfr" },
  { id: "linkedin", label: "BETLAI on LinkedIn", href: "https://www.linkedin.com/company/betlaigroup/" },
  { id: "x", label: "BETLAI on X (Twitter)", href: "https://x.com/betlaigroup?s=11&t=uAtu5B6y8PW-rmgMijKljw" },
  { id: "youtube", label: "BETLAI on YouTube", href: "https://youtube.com/@betlaigroup?si=_AiCWHggKbO0R7kW" },
  { id: "threads", label: "BETLAI on Threads", href: "https://www.threads.com/@betlaigroup?igshid=NTc4MTIwNjQ2YQ==" },
];

export const HASH_ROUTER: boolean = __HASH_ROUTER__;

/** Prefix for static assets. Absolute for the production build, relative for the portable preview build. */
export const BASE = __HASH_ROUTER__ ? "./" : "/";
export const asset = (p: string) => `${BASE}assets/${p}`;

/** URL for use inside CSS custom properties. url() in a custom property resolves against the stylesheet,
 *  not the page, so with a relative base (portable preview build) it must be made absolute at runtime. */
export const cssAsset = (p: string) => {
  const a = asset(p);
  return typeof document !== "undefined" && !a.startsWith("/") && !/^https?:/.test(a) ? new URL(a, document.baseURI).href : a;
};
