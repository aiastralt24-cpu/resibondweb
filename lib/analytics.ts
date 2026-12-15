export const GA_MEASUREMENT_ID = "G-QBPRK61LGX";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    __resibondGaConfigured?: boolean;
  }
}

export function initializeGoogleAnalytics() {
  if (typeof window === "undefined") return false;
  if (window.__resibondGaConfigured) return true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function (..._args: unknown[]) {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_MEASUREMENT_ID, { send_page_view: false });
  window.__resibondGaConfigured = true;
  return true;
}

export function trackEvent(name: string, parameters: Record<string, string | number | boolean | undefined> = {}) {
  if (!initializeGoogleAnalytics()) return;
  window.gtag?.("event", name, parameters);
}
