import type { Metadata } from "next";
import { MfaPanel } from "./panel";

export const metadata: Metadata = { title: "Account verification", robots: { index: false, follow: false } };
export default async function MfaPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area } = await searchParams;
  return <MfaPanel area={area === "portal" ? "portal" : "cms"} />;
}
