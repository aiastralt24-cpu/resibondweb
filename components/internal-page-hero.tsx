import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro } from "@/components/cms-page-content";
import { CmsPageSections } from "@/components/cms-page-content";
type InternalPageHeroProps = {
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  className?: string;
};

export function InternalPageHero({
  path,
  eyebrow,
  title,
  description,
  className = "",
}: InternalPageHeroProps) {
  return <><header className={`internal-page-hero ${className}`.trim()} data-inner-page-hero>
    <div className="internal-page-hero__copy">
      <span className="section-index">{eyebrow}</span>
      <SeoHeading path={path}>{title}</SeoHeading>
      <CmsIntro path={path}>{description}</CmsIntro>
    </div>
  </header><CmsPageSections path={path} /></>;
}
