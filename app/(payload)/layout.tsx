import { cmsRuntimeAvailable } from "@/lib/cms-runtime";
import type { ServerFunctionClient } from "payload";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import config from "@payload-config";
import "@payloadcms/next/css";
import "./cms-brand.css";
import { importMap } from "./cms/importMap.js";

const serverFunction: ServerFunctionClient = async (args) => {
  "use server";
  if (!cmsRuntimeAvailable()) throw new Error("CMS is not configured.");
  return handleServerFunctions({ ...args, config, importMap });
};

export default function PayloadLayout({ children }: { children: React.ReactNode }) {
  if (!cmsRuntimeAvailable()) return <html lang="en"><body>{children}</body></html>;
  return RootLayout({ children, config, importMap, serverFunction });
}
