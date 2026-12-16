import type { ReactNode } from "react";
import { getPageIntro, getPageSections } from "@/lib/cms-seo";

export async function CmsIntro({ path, children, className }: { path: string; children: ReactNode; className?: string }) {
  return <p className={className}>{await getPageIntro(path) || children}</p>;
}

export async function CmsPageSections({ path }: { path: string }) {
  const sections = await getPageSections(path);
  if (!sections.length) return null;
  return <section className="cms-page-content section-shell" aria-label="Additional page content">
    {sections.map((section, index) => <article key={index}><h2>{section.heading}</h2>
      {(section.body || "").split(/\n{2,}/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
    </article>)}
  </section>;
}
