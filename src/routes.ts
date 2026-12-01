export type RouteKey = "home" | "story" | "about" | "products" | "vision" | "contact" | "privacy" | "404";

export interface RouteMeta {
  key: RouteKey;
  path: string;
  label: string;
  /** short label used in the footer / chapter navigation */
  chapter: string;
  /** false for pages that are not part of the numbered chapters (Contact Us, Privacy, 404) */
  numbered?: boolean;
  title: string;
  description: string;
}

/** The five numbered chapters, in reading order, followed by utility and legal pages (not chapters). */
export const ROUTES: RouteMeta[] = [
  {
    key: "home", path: "/", label: "Home", chapter: "Home",
    title: "BETLAI — Rooted in Tradition. Growing Through Innovation.",
    description: "BETLAI PRIVATE LIMITED turns betel leaf into modern consumer products: Betel Candy, Betel Brew and Betel Mukwas. Sivagangai, Tamil Nadu.",
  },
  {
    key: "story", path: "/story", label: "Our Story", chapter: "Our Story",
    title: "Our Story — Seven Generations of Heritage | BETLAI",
    description: "Born from the soil. Rooted in tradition. Driven by innovation. The founder's story of seven generations of betel farming and the vision behind BETLAI.",
  },
  {
    key: "about", path: "/about", label: "About Us", chapter: "About Us",
    title: "About BETLAI — Company, Vision & Mission",
    description: "BETLAI PRIVATE LIMITED: a betel-leaf-based product company built on agricultural heritage. Our vision, mission, values and business information.",
  },
  {
    key: "products", path: "/products", label: "Products", chapter: "Products",
    title: "Products — Betel Candy, Betel Brew & Betel Mukwas | BETLAI",
    description: "Our BETLAI products: Betel Candy, Betel Brew in four flavours, and Betel Mukwas. Made with betel leaf, packed for everyday life.",
  },
  {
    key: "vision", path: "/vision", label: "Our Vision", chapter: "Our Vision",
    title: "Our Vision — Growing a Legacy for Generations | BETLAI",
    description: "Where BETLAI is heading: an integrated betel leaf business built on agriculture, processing, product innovation, manufacturing and market expansion, for generations to come.",
  },
  {
    key: "contact", path: "/contact", label: "Contact Us", chapter: "Contact us", numbered: false,
    title: "Contact Us — Talk to BETLAI",
    description: "Get in touch with BETLAI PRIVATE LIMITED, Sivagangai, Tamil Nadu: product, distributor and wholesale enquiries, phone, email and social channels.",
  },
  {
    key: "privacy", path: "/privacy", label: "Privacy Policy", chapter: "Privacy", numbered: false,
    title: "Privacy Policy | BETLAI PRIVATE LIMITED",
    description: "Privacy policy and personal data protection terms for BETLAI PRIVATE LIMITED in compliance with India's DPDP Act 2023.",
  },
  {
    key: "404", path: "/404", label: "Page Not Found", chapter: "404", numbered: false,
    title: "Page Not Found (404) | BETLAI",
    description: "The page you are looking for does not exist. BETLAI PRIVATE LIMITED.",
  },
];

/** Chapter count shown as "/ 05" in the page headers: Contact Us, Privacy and 404 are not chapters. */
export const CHAPTER_TOTAL = String(ROUTES.filter((r) => r.numbered !== false).length).padStart(2, "0");

/** Old or retired addresses that should land on a live chapter. */
export const ALIASES: Record<string, string> = { "/approach": "/", "/process": "/", "/purpose": "/" };

export const routeIndex = (path: string) => ROUTES.findIndex((r) => r.path === path);
export const findRoute = (path: string) => ROUTES.find((r) => r.path === path);
