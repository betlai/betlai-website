declare const __HASH_ROUTER__: boolean;
declare const __SITE_URL__: string;

interface Window {
  trackEvent?: (name: string, params?: Record<string, unknown>) => void;
  gtag?: (...args: unknown[]) => void;
  dataLayer?: unknown[];
}
