import type { ComponentType } from "react";
import { findRoute, type RouteKey } from "../routes";
import { ChapterNav, Footer } from "../components/Layout";
import Home from "./Home";
import Story from "./Story";
import About from "./About";
import Products from "./Products";
import Vision from "./Vision";
import Contact from "./Contact";
import Privacy from "./Privacy";

const PAGES: Record<RouteKey, ComponentType> = { home: Home, story: Story, about: About, products: Products, vision: Vision, contact: Contact, privacy: Privacy };

/** One page = its <main> chapter + the "next chapter" band + the shared footer, so all of it turns with the page. */
export function PageFor({ path }: { path: string }) {
  const route = findRoute(path)!;
  const Page = PAGES[route.key];
  return (
    <>
      <main tabIndex={-1} className={`page page--${route.key}`} data-route={route.key}>
        <Page />
      </main>
      <ChapterNav path={path} />
      <Footer />
    </>
  );
}
