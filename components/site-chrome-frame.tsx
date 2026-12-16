"use client";
import { usePathname } from "next/navigation";
import { SiteMotion } from "./site-motion";

export function SiteChromeFrame({ header, footer, children }: { header: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const admin = usePathname().startsWith("/admin");
  return <>{!admin && <SiteMotion/>}{!admin && header}<main id="main-content" tabIndex={-1}>{children}</main>{!admin && footer}</>;
}
