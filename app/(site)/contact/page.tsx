import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";
import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";
import { getProducts } from "@/lib/catalog-data";
import { EnquiryForm } from "@/components/enquiry-form";
import { createPageMetadata } from "@/lib/seo";

const baseMetadata = staticSeo["/contact"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; source?: string }>;
}) {
  const query = await searchParams;
  const products = await getProducts();

  return (
    <div className="contact-page">
      <section className="contact-enquiry" aria-labelledby="contact-title">
        <div className="contact-intro">
          <SeoHeading path={"/contact"} id="contact-title">Tell us what you’re working on.</SeoHeading>
          <CmsIntro path="/contact">Tell us the product, surfaces and application. We’ll direct your enquiry to the right team.</CmsIntro>
          <div className="contact-response-time">
            <span aria-hidden="true" />
            Usually answered within one business day.
          </div>
        </div>

        <div className="contact-form-panel" id="enquiry-form">
          <EnquiryForm products={products} product={query.product} source={query.source} />
        </div>
      </section>

      <section className="contact-office" aria-labelledby="contact-office-title">
        <div>
          <span className="section-index">Astral Adhesives customer care</span>
          <h2 id="contact-office-title">Speak directly with the team.</h2>
        </div>
        <address>
          <div><strong>Customer care</strong><a href="tel:+917311103331">+91 73111 03331</a></div>
          <div><strong>Email</strong><a href="mailto:customercare@astraladhesives.com">customercare@astraladhesives.com</a></div>
          <div><strong>Registered &amp; corporate office</strong><span>“Astral House”, 207/1, Behind Rajpath Club, Off S.G. Highway, Ahmedabad 380059, Gujarat</span></div>
        </address>
      </section>
      <CmsPageSections path="/contact" />
    </div>
  );
}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/contact");
}

export const revalidate = 60;
