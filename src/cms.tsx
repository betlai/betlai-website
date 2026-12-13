import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { PRODUCTS, type Product } from "./content";

export const CMS_BASE = "https://betlai-admin.betlaigroup.workers.dev";
export const CMS_PUBLIC_ENDPOINT = `${CMS_BASE}/api/website/public`;

export function cmsImageUrl(filename: string): string {
  if (!filename) return "";
  if (/^https?:\/\//.test(filename)) return filename;
  return `${CMS_BASE}/uploads/${encodeURIComponent(filename.replace(/^\/+/, ""))}`;
}

export interface CmsPayload {
  site?: Record<string, unknown>;
  pages?: Record<string, unknown>[];
  media?: Record<string, unknown> | unknown[];
  products?: Record<string, unknown>[];
  brandingDraft?: Record<string, unknown>;
}

const CmsCtx = createContext<CmsPayload | null>(null);
export const useCms = () => useContext(CmsCtx);

export function useCmsPage(slug: string) {
  const cms = useCms();
  const pages = Array.isArray(cms?.pages) ? cms.pages : [];
  return pages.find((p: any) => p.slug === slug && p.status === "Published") as any;
}

export type DisplayProduct = Product & { remoteImage?: string };

/** Maps live admin products to the storefront Product shape, falling back to static PRODUCTS. */
export function useCmsProducts(): DisplayProduct[] {
  const cms = useCms();
  const raw = Array.isArray(cms?.products) ? cms.products : [];
  if (!raw.length) return PRODUCTS;

  return raw.map((item: any, idx: number) => {
    const base =
      PRODUCTS.find(
        (p) =>
          p.id === item.id ||
          p.id === item.slug ||
          p.name.toLowerCase() === String(item.name || "").toLowerCase()
      ) ?? PRODUCTS[idx % PRODUCTS.length];

    const imgFile = item.image || item.imageUrl || item.photo;
    return {
      ...base,
      id: String(item.slug || item.sku || item.id || base.id).toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      name: String(item.name || base.name),
      category: String(item.line || item.category || base.category),
      tagline: String(item.tagline || (item.mrp ? `MRP ₹${item.mrp}` : base.tagline)),
      description: String(item.description || base.description),
      remoteImage: imgFile ? cmsImageUrl(String(imgFile)) : undefined,
    };
  });
}

/** Fetches live CMS data from betlai-admin on the client; static pre-rendered content renders immediately. */
export function CmsProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CmsPayload | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(CMS_PUBLIC_ENDPOINT, { signal: ctrl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<CmsPayload>) : null))
      .then((json) => {
        if (json) setData(json);
      })
      .catch(() => {
        /* keep static fallback when offline or aborted */
      });
    return () => ctrl.abort();
  }, []);

  return <CmsCtx.Provider value={data}>{children}</CmsCtx.Provider>;
}
