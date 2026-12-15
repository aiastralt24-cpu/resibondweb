import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const staticSeo: Record<string, Metadata> = {
  "/about": createPageMetadata({title:"About Resibond & Astral Adhesives",description:"Meet Resibond, the seal specialist from Astral Adhesives, and explore its professional sealing and bonding product system.",path:"/about"}),
  "/applications": createPageMetadata({ title: "Sealants by Application", description: "Find Resibond products for bathrooms, glazing, weatherproofing, mounting, bonding and specialist applications.", path: "/applications" }),
  "/brands": createPageMetadata({ title: "Resibond Product Ranges", description: "Explore the Resibond and Resibond NXT professional sealant and adhesive ranges by application and chemistry.", path: "/brands" }),
  "/chemistries": createPageMetadata({ title: "Sealant & Adhesive Chemistries", description: "Compare Resibond acrylic, acetoxy, neutral, hybrid and SBS products, their benefits, applications and limitations.", path: "/chemistries" }),
  "/compare": { title: "Compare Products", description: "Compare Resibond products by chemistry, applications, substrates and environment.", robots: { index: false, follow: true } },
  "/contact": createPageMetadata({ title: "Contact Resibond", description: "Contact Resibond for product selection, dealer, project, document or technical support enquiries.", path: "/contact" }),
  "/environments": createPageMetadata({ title: "Sealants by Environment", description: "Explore Resibond sealants and adhesives for interior, exterior and specialist working environments.", path: "/environments" }),
  "/": {
  title: { absolute: "Resibond | Professional Sealants & Adhesives" },
  description: "Explore Resibond professional sealants and adhesives for glazing, weatherproofing, sanitary applications, gap filling and bonding.",
  alternates: { canonical: "/" },
},
  "/privacy": {title:"Privacy Notice",description:"How information submitted through the Resibond website is used.",alternates:{canonical:"/privacy"}},
  "/product-finder": createPageMetadata({ title: "Sealant Product Finder", description: "Find the right Resibond sealant or adhesive by application, surfaces, environment and chemistry.", path: "/product-finder" }),
  "/products": createPageMetadata({ title: "Professional Sealants & Adhesives", description: "Browse Resibond professional sealants and adhesives across acrylic, acetoxy, neutral, hybrid and SBS chemistries.", path: "/products" }),
  "/solutions": createPageMetadata({ title: "Sealant & Adhesive Solutions", description: "Explore Resibond solutions for bathrooms, doors and windows, glazing, weatherproofing, mounting and bonding.", path: "/solutions" }),
  "/substrates": createPageMetadata({ title: "Sealants by Surface & Substrate", description: "Find Resibond sealants and adhesives for glass, aluminium, mirror, metal, wood, UPVC and other substrates.", path: "/substrates" }),
  "/technical-data-sheets": {title:"Technical Data Sheets",description:"Access available official Resibond product technical data sheets.",alternates:{canonical:"/technical-data-sheets"}},
};
