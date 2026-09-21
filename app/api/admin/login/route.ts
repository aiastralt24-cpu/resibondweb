import { NextRequest,NextResponse } from "next/server";
import { adminCookie,createLegacySession,verifyLegacyPassword } from "@/lib/admin-auth";
import { adminConfig,authenticateStaff,createStaffSession } from "@/lib/admin-users";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request:NextRequest){
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"local";
  if(!await allowRequest(`admin-login:${ip}`,5,15*60_000))return NextResponse.json({error:"Too many sign-in attempts. Try again later."},{status:429});
  const body=await request.json().catch(()=>null);const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";const password=typeof body?.password==="string"?body.password:"";
  let token:string|null=null;
  if(adminConfig()?.anonKey){const user=await authenticateStaff(email,password);if(user)token=await createStaffSession(user,{ip,userAgent:request.headers.get("user-agent")||undefined});}
  if(!token){const expected=(process.env.ADMIN_EMAIL||"admin@resibond.in").toLowerCase();if(email===expected&&verifyLegacyPassword(password))token=createLegacySession(email);}
  if(!token)return NextResponse.json({error:"Invalid email or password."},{status:401});
  const response=NextResponse.json({ok:true});response.cookies.set(adminCookie.name,token,adminCookie.options);return response;
}
