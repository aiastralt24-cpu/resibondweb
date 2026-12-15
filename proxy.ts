import { cmsRuntimeAvailable, cmsUnavailableResponse } from "./lib/cms-runtime";
import { cookieValue, mfaCookie, readMfaTicket } from "./lib/mfa-crypto";
import { cmsRequestAuthorized } from "./lib/cms-mfa-access";
import { NextResponse, type NextRequest } from "next/server";
import { findRedirect } from "@/lib/redirect-lookup";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (!cmsRuntimeAvailable() && (pathname === "/cms" || pathname.startsWith("/cms/") ||
    pathname === "/api/cms" || pathname.startsWith("/api/cms/"))) return cmsUnavailableResponse();
  if (pathname.startsWith("/api/cms/")) {
    let collection: string;
    try { collection = decodeURIComponent(pathname.slice("/api/cms/".length).split("/")[0]); }
    catch { return NextResponse.json({ error: "Invalid path." }, { status: 400 }); }
    if (collection.startsWith("payload-") && !await cmsRequestAuthorized(request.headers)) {
      return NextResponse.json({ error: "MFA verification required." }, { status: 403 });
    }
    return NextResponse.next();
  }
  if (pathname === "/cms" || pathname.startsWith("/cms/")) {
    const token = cookieValue(request.headers, "payload-token");
    const ticket = readMfaTicket(cookieValue(request.headers, mfaCookie("cms")), "cms", token);
    if (token && !ticket && pathname !== "/cms/login" && pathname !== "/cms/create-first-user") {
      return NextResponse.redirect(new URL("/mfa?area=cms", request.url));
    }
    return NextResponse.next();
  }
  const redirect = await findRedirect(pathname);
  if (!redirect) return NextResponse.next();
  const destination = request.nextUrl.clone();
  destination.pathname = redirect.destination;
  return NextResponse.redirect(destination, redirect.status === "301" ? 301 : 302);
}

export const config = {
  matcher: ["/cms/:path*", "/api/cms/:path*", "/((?!api|cms|admin|_next|assets|documents|cms-media|robots\\.txt|sitemap\\.xml|llms\\.txt|icon\\.png).*)"],
};
