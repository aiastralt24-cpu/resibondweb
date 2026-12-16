"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, SearchCheck, ShieldCheck, ScanEye, History } from "lucide-react";

function WorkspaceLink({ href, label, icon: Icon }: {
  href: string; label: string; icon: typeof LayoutDashboard;
}) {
  const pathname = usePathname();
  const active = pathname === href;
  return <Link href={href} prefetch={false} className={"resibond-nav-link" + (active ? " is-active" : "")}
    aria-current={active ? "page" : undefined}>
    <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
  </Link>;
}

export function WorkspaceHomeLink() {
  return <div className="resibond-workspace-nav">
    <span className="resibond-nav-caption">Workspace</span>
    <WorkspaceLink href="/cms" label="Overview" icon={LayoutDashboard} />
    <WorkspaceLink href="/cms/seo-dashboard" label="SEO Dashboard" icon={SearchCheck} />
    <WorkspaceLink href="/cms/site-audit" label="Page & media audit" icon={ScanEye} />
    <WorkspaceLink href="/cms/collections/audit-logs" label="Change log" icon={History} />
  </div>;
}

export function AccountSecurityLink() {
  return <div className="resibond-workspace-nav resibond-nav-security">
    <WorkspaceLink href="/mfa?area=cms" label="Account security" icon={ShieldCheck} />
  </div>;
}
