import { csrfMfaCookieOptions, mfaKey, pendingCookie, signMfaTicket } from "@/lib/mfa-crypto";
import { NextRequest,NextResponse } from "next/server";
import { adminCookie,createLegacySession,verifyLegacyPassword } from "@/lib/admin-auth";
import { adminConfig,authenticateStaff,createStaffSession } from "@/lib/admin-users";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request:NextRequest){
  try { mfaKey(); } catch { return NextResponse.json({error:"MFA is not configured."},{status:503}); }
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"local";
  if(!await allowRequest(`admin-login:${ip}`,5,15*60_000))return NextResponse.json({error:"Too many sign-in attempts. Try again later."},{status:429});
  const body=await request.json().catch(()=>null);const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";const password=typeof body?.password==="string"?body.password:"";
  let token:string|null=null;let subject="";
  if(adminConfig()?.anonKey){const user=await authenticateStaff(email,password);if(user){token=await createStaffSession(user,{ip,userAgent:request.headers.get("user-agent")||undefined});subject=user.user_id;}}
  if(!token){const expected=(process.env.ADMIN_EMAIL||"admin@resibond.in").toLowerCase();if(email===expected&&verifyLegacyPassword(password)){token=createLegacySession(email);subject="legacy-admin";}}
  if(!token)return NextResponse.json({error:"Invalid email or password."},{status:401});
  const response=NextResponse.json({ok:true});response.cookies.set(adminCookie.name,token,adminCookie.options);
  response.cookies.set(pendingCookie,signMfaTicket("portal",subject,token,"pending",600),csrfMfaCookieOptions(600));
  response.cookies.set("resibond_mfa_portal","",csrfMfaCookieOptions(0));
  return response;
}
