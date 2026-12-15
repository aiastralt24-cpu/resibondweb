import type { Metadata } from "next";
import { MfaPanel } from "../panel";

export const metadata: Metadata = { title: "MFA recovery", robots: { index: false, follow: false } };
export default async function ManageMfaPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area } = await searchParams;
  return <MfaPanel area={area === "portal" ? "portal" : "cms"} manage />;
}
