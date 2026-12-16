import { SeoHeading } from "@/components/seo-heading";
import { CmsIntro, CmsPageSections } from "@/components/cms-page-content";
import { staticSeo } from "@/lib/seo-defaults";
import type { Metadata as CmsMetadata } from "next";
import { applyCmsSEO } from "@/lib/cms-seo";
import type { Metadata } from "next";import Link from "next/link";
const baseMetadata = staticSeo["/privacy"];
export default function Page(){return <><header className="page-hero compact-page-hero"><span className="section-index">Privacy notice</span><SeoHeading path={"/privacy"}>Your enquiry information.</SeoHeading><CmsIntro path="/privacy">A concise explanation of what this website collects and why.</CmsIntro></header><section className="content-page"><div><span className="section-index">Website submissions</span><h2>Used for relevant product follow-up.</h2></div><article><h2>Information collected</h2><p>General enquiries can include your name, mobile number, email, city, user type, product interest and application details. Technical data sheet requests collect your name, mobile number, requested product, submission source and time.</p><h2>How it is used</h2><p>The information is used to respond to enquiries, understand product interest, provide requested technical documents and improve relevant follow-up. It is not collected through the website for direct online payment.</p><h2>Access and retention</h2><p>Submission records are available only through the protected Resibond administration portal and authorised database access. Records should be retained only for legitimate enquiry follow-up and operational reporting.</p><h2>Your choices</h2><p>You can ask the Resibond team to review or remove information submitted through this website by using the contact form and identifying the relevant mobile number, or by emailing <a href="mailto:customercare@astraladhesives.com">customercare@astraladhesives.com</a>.</p><p>For the parent company&apos;s website terms and privacy information, refer to the <a href="https://www.astraladhesives.com/privacy-policy" target="_blank" rel="noreferrer">Astral Adhesives privacy policy ↗</a>.</p><p><Link className="button primary" href="/contact?source=privacy-request">Contact Resibond →</Link></p></article></section><CmsPageSections path="/privacy" /></>}

export async function generateMetadata(): Promise<CmsMetadata> {
  return applyCmsSEO(baseMetadata, "/privacy");
}

export const revalidate = 60;
