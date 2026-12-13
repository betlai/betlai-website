import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const CMS_BASE = "https://betlai-admin.betlaigroup.workers.dev";
export const CMS_PUBLIC_ENDPOINT = `${CMS_BASE}/api/website/public`;

export function cmsImageUrl(filename: string): string {
  if (!filename) return "";
  if (/^https?:\/\//.test(filename)) return filename;
  return `${CMS_BASE}/uploads/${encodeURIComponent(filename.replace(/^\/+/, ""))}`;
}

export interface CmsPayload {
  site?: Record<string, unknown>;
  pages?: Record<string, unknown> | unknown[];
  media?: Record<string, unknown> | unknown[];
  brandingDraft?: Record<string, unknown> | null;
}

const CmsCtx = createContext<CmsPayload | null>(null);
export const useCms = () => useContext(CmsCtx);

export function useCmsPage(slug: string) {
  const cms = useCms();
  const pages = Array.isArray(cms?.pages) ? cms.pages : [];
  return pages.find((p: any) => p.slug === slug && p.status === "Published") as any;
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
