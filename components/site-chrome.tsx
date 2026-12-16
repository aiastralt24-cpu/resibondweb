import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { SiteChromeFrame } from "./site-chrome-frame";
import { getSiteImageAlt } from "@/lib/site-image-alt";

const logo = "/assets/logos/resibond-logo-white-transparent.png";

export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const logoAlt = await getSiteImageAlt(logo, "Resibond");
  return <SiteChromeFrame header={<SiteHeader logoAlt={logoAlt}/>} footer={<SiteFooter logoAlt={logoAlt}/>}>
    {children}
  </SiteChromeFrame>;
}
