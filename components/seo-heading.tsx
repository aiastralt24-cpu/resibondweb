import type { ReactNode } from "react";
import { getSeoHeading } from "@/lib/cms-seo";

export async function SeoHeading({ path, children, id }: { path: string; children: ReactNode; id?: string }) {
  return <h1 id={id}>{await getSeoHeading(path) || children}</h1>;
}
