"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { GA_MEASUREMENT_ID, initializeGoogleAnalytics } from "@/lib/analytics";

function PageViewTracker() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const lastLocation = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || !initializeGoogleAnalytics()) return;
    const location = window.location.href;
    if (lastLocation.current === location) return;
    const referrer = lastLocation.current || document.referrer;
    lastLocation.current = location;
    window.gtag?.("event", "page_view", {
      page_title: document.title,
      page_location: location,
      page_path: query ? pathname + "?" + query : pathname,
      page_referrer: referrer,
    });
  }, [pathname, query]);

  return null;
}

export function GoogleAnalytics() {
  return <>
    <Script
      id="resibond-google-tag"
      src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
      strategy="afterInteractive"
    />
    <Suspense fallback={null}><PageViewTracker /></Suspense>
  </>;
}
