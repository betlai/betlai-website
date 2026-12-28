import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { ALIASES, ROUTES, findRoute, routeIndex, type RouteMeta } from "./routes";
import { HASH_ROUTER } from "./config";
import { isReduced, useIsoLayoutEffect } from "./hooks";
import { PageFor } from "./pages";

/** Length of the 3D "turn the chapter" transition, in ms (keep in sync with --t-page in transitions.css). */
export const TRANSITION_MS = 1100;
const REDUCED_MS = 320;

type LayerState = "idle" | "entering" | "leaving";
interface Layer { path: string; state: LayerState; scroll: number }
interface Ctx {
  path: string;
  route: RouteMeta;
  layers: Layer[];
  dir: 1 | -1;
  announce: string;
  navigate: (to: string) => void;
}

const RouterCtx = createContext<Ctx>(null as unknown as Ctx);
export const useRouter = () => useContext(RouterCtx);

function normalize(p: string): string {
  if (!p.startsWith("/")) p = "/" + p;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (p.endsWith("/index.html")) p = p.slice(0, -"/index.html".length) || "/";
  if (ALIASES[p]) p = ALIASES[p];
  return findRoute(p) ? p : "/";
}

export function readPath(): string {
  if (typeof window === "undefined") return "/";
  if (!HASH_ROUTER) return normalize(window.location.pathname);
  // portable build: plain "#about" names ("#home" for the start page); the older "#/about" form still resolves
  const h = window.location.hash.replace(/^#\/?/, "");
  return normalize(!h || h === "home" ? "/" : "/" + h);
}

const urlFor = (path: string) => (HASH_ROUTER ? (path === "/" ? "#home" : "#" + path.slice(1)) : path);

export function Router({ initialPath, children }: { initialPath: string; children: ReactNode }) {
  const [layers, setLayers] = useState<Layer[]>([{ path: initialPath, state: "idle", scroll: 0 }]);
  const [dir, setDir] = useState<1 | -1>(1);
  const [announce, setAnnounce] = useState("");
  const current = layers[layers.length - 1].path;
  const currentRef = useRef(current);
  currentRef.current = current;
  const timer = useRef(0);
  const first = useRef(true);
  const navs = useRef(0);

  const go = useCallback((target: string, push: boolean) => {
    const to = normalize(target);
    const from = currentRef.current;
    if (to === from) {
      window.scrollTo({ top: 0, behavior: isReduced() ? "auto" : "smooth" });
      return;
    }
    if (push) {
      try {
        window.history.pushState({ path: to }, "", urlFor(to));
      } catch {
        window.location.hash = HASH_ROUTER ? urlFor(to) : (to === "/" ? "#home" : "#" + to.slice(1));
      }
    }
    const sy = window.scrollY;
    setDir(routeIndex(to) > routeIndex(from) ? 1 : -1);
    window.clearTimeout(timer.current);
    setLayers((ls) => {
      const prev = ls[ls.length - 1];
      return [{ path: prev.path, state: "leaving", scroll: sy }, { path: to, state: "entering", scroll: 0 }];
    });
    timer.current = window.setTimeout(
      () => setLayers((ls) => ls.filter((l) => l.state !== "leaving").map((l) => ({ ...l, state: "idle" as const }))),
      isReduced() ? REDUCED_MS : TRANSITION_MS
    );
  }, []);

  // browser back / forward
  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    const onPop = () => go(readPath(), false);
    window.addEventListener("popstate", onPop);
    // unknown URL on first load (e.g. served from 404.html): normalise to a real route
    const real = readPath();
    if (real !== initialPath) go(real, false);
    else if (!HASH_ROUTER && window.location.pathname.replace(/\/+$/, "") !== real.replace(/\/+$/, "") && real === "/") {
      try { window.history.replaceState({ path: real }, "", "/"); } catch { /* restricted history */ }
    }
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go]);

  // when a new page is committed: start at the top, update <head>, move focus, announce
  useIsoLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
  }, [current]);

  useEffect(() => {
    const route = findRoute(current)!;
    document.title = route.title;
    const set = (sel: string, attr: string, val: string) => document.head.querySelector(sel)?.setAttribute(attr, val);
    set('meta[name="description"]', "content", route.description);
    set('meta[property="og:title"]', "content", route.title);
    set('meta[property="og:description"]', "content", route.description);
    if (!HASH_ROUTER) {
      const canon = __SITE_URL__.replace(/\/$/, "") + (route.path === "/" ? "/" : route.path);
      set('link[rel="canonical"]', "href", canon);
      set('meta[property="og:url"]', "content", canon);
    }
    if (navs.current++ > 0) {
      setAnnounce(`${route.label} — chapter ${routeIndex(current) + 1} of ${ROUTES.length}`);
      const main = document.querySelector<HTMLElement>('.layer:not([data-state="leaving"]) main');
      main?.focus({ preventScroll: true });
      const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
      if (typeof gtag === "function") {
        gtag("event", "page_view", {
          page_path: route.path,
          page_title: route.title,
          page_location: window.location.href,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const value: Ctx = {
    path: current,
    route: findRoute(current)!,
    layers,
    dir,
    announce,
    navigate: (to) => go(to, true),
  };
  return <RouterCtx.Provider value={value}>{children}</RouterCtx.Provider>;
}

/** Internal link: real href for crawlers / open-in-new-tab, client-side 3D transition for normal clicks. */
export function Link({ to, children, onClick, ...rest }: { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const { navigate } = useRouter();
  return (
    <a
      href={urlFor(to)}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

/** Renders every live layer: the page being left stays mounted (so it keeps its look) while the new one turns in. */
export function Stage() {
  const { layers, dir } = useRouter();
  return (
    <div className="stage" data-dir={dir > 0 ? "fwd" : "back"} data-busy={layers.length > 1 ? "1" : undefined}>
      {layers.map((l) => (
        <div
          key={l.path}
          className="layer"
          data-state={l.state}
          data-page={findRoute(l.path)!.key}
          style={{ ["--scroll" as string]: `${l.scroll}px` }}
          aria-hidden={l.state === "leaving" ? true : undefined}
          inert={l.state === "leaving" ? true : undefined}
        >
          <div className="layer__inner">
            <PageFor path={l.path} />
          </div>
          <div className="layer__shade" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
