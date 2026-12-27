import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { adminConfig, sessionFromToken, type AdminSession } from "@/lib/admin-users";
import { cookieValue, mfaCookie, readMfaTicket } from "@/lib/mfa-crypto";

const COOKIE="resibond_admin";
function secret(){
  const value=process.env.ADMIN_SESSION_SECRET;
  return value && value.length>=32 ? value : null;
}
function sign(payload:string){const key=secret();if(!key)throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");return createHmac("sha256",key).update(payload).digest("hex");}

function legacyHash(){
  if(process.env.ADMIN_LEGACY_ENABLED !== "true")return null;
  const stored=process.env.ADMIN_PASSWORD_HASH;
  if(!stored)return null;
  const [algorithm,salt,hash,...extra]=stored.split(":");
  if(algorithm!=="scrypt"||!salt||!hash||extra.length||!/^[a-f0-9]{128}$/i.test(hash))return null;
  return {salt,hash};
}

export function verifyLegacyPassword(password:string){
  const stored=legacyHash();
  if(!stored||!secret())return false;
  const {salt,hash}=stored;
  const candidate=scryptSync(password,salt,64);const expected=Buffer.from(hash,"hex");return candidate.length===expected.length&&timingSafeEqual(candidate,expected);
}
export function createLegacySession(email:string){if(!legacyHash())throw new Error("Legacy access is disabled.");const payload=Buffer.from(JSON.stringify({email,exp:Date.now()+8*60*60*1000})).toString("base64url");return `legacy.${payload}.${sign(payload)}`;}
function readLegacy(value:string):AdminSession|null{if(!legacyHash()||!secret())return null;const [,payload,signature,...extra]=value.split(".");if(!payload||!signature||extra.length)return null;const expected=Buffer.from(sign(payload));const supplied=Buffer.from(signature);if(expected.length!==supplied.length||!timingSafeEqual(expected,supplied))return null;try{const data=JSON.parse(Buffer.from(payload,"base64url").toString());if(typeof data.email!=="string"||typeof data.exp!=="number"||!Number.isFinite(data.exp)||data.exp<=Date.now())return null;return {legacy:true,user:{user_id:"legacy-admin",email:data.email,full_name:"Legacy administrator",role:"super_admin",team:"customer-care",active:true,created_at:new Date(0).toISOString()}};}catch{return null;}}

export async function passwordAdminSession(value:string):Promise<AdminSession|null>{
  if(!secret()||!value)return null;
  if(value.startsWith("legacy."))return readLegacy(value);
  if(!adminConfig())return null;
  try{return await sessionFromToken(value);}catch{return null;}
}
export async function getAdminSession(){
  const requestHeaders = new Headers(await headers());
  const value = cookieValue(requestHeaders, COOKIE);
  const ticket = readMfaTicket(cookieValue(requestHeaders, mfaCookie("portal")), "portal", value);
  if (!ticket) return null;
  const session = await passwordAdminSession(value);
  if (!session || session.user.user_id !== ticket.subject) return null;
  try {
    const { findCredential, getMfaPayload, identityFor } = await import("@/lib/mfa-store");
    const record = await findCredential(await getMfaPayload(), identityFor("portal", ticket.subject));
    return record?.active && record.generation === ticket.credential ? session : null;
  } catch { return null; }
}
export async function isAdmin(){return Boolean(await getAdminSession());}
export const adminCookie={name:COOKIE,options:{httpOnly:true,sameSite:"lax" as const,secure:process.env.NODE_ENV==="production",path:"/",maxAge:12*60*60}};
