import { cmsRuntimeAvailable } from "@/lib/cms-runtime";
import type { Metadata } from "next";
import config from "@payload-config";
import { RootPage, generatePageMetadata } from "@payloadcms/next/views";
import { importMap } from "../importMap.js";

type Args = {
  params: Promise<{ segments?: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] }>;
};

export const generateMetadata = ({ params, searchParams }: Args): Promise<Metadata> =>
  cmsRuntimeAvailable() ? generatePageMetadata({ config, params, searchParams }) : Promise.resolve({ title: "CMS unavailable" });

export default function CmsPage({ params, searchParams }: Args) {
  if (!cmsRuntimeAvailable()) return <main><h1>CMS unavailable</h1><p>Configure the production CMS environment to enable access.</p></main>;
  return RootPage({ config, params: params as Promise<{ segments: string[] }>, searchParams, importMap });
}
