import { csrfMfaCookieOptions, mfaCookie, pendingCookie } from "@/lib/mfa-crypto";
import { NextResponse } from "next/server";
import { adminCookie } from "@/lib/admin-auth";
import { revokeStaffSession } from "@/lib/admin-users";

export async function POST(request:Request){
  const cookie=request.headers.get("cookie")?.split(";").map((item)=>item.trim()).find((item)=>item.startsWith(`${adminCookie.name}=`));
  const token=cookie?decodeURIComponent(cookie.slice(adminCookie.name.length+1)):"";
  if(token&&!token.startsWith("legacy."))await revokeStaffSession(token).catch(()=>undefined);
  const response=NextResponse.redirect(new URL("/admin/login",request.url));response.cookies.set(adminCookie.name,"",{...adminCookie.options,maxAge:0});response.cookies.set(mfaCookie("portal"),"",csrfMfaCookieOptions(0));response.cookies.set(pendingCookie,"",csrfMfaCookieOptions(0));return response;
}
