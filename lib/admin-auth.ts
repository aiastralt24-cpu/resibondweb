import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { adminConfig, sessionFromToken, type AdminSession } from "@/lib/admin-users";

const COOKIE="resibond_admin";
function secret(){return process.env.ADMIN_SESSION_SECRET||(process.env.NODE_ENV!=="production"?"local-resibond-admin-session-secret":null);}
function sign(payload:string){const key=secret();if(!key)throw new Error("ADMIN_SESSION_SECRET is required in production.");return createHmac("sha256",key).update(payload).digest("hex");}

export function verifyLegacyPassword(password:string){
  const stored=process.env.ADMIN_PASSWORD_HASH;
  if(!stored&&process.env.NODE_ENV!=="production")return password==="resibond-local-admin";
  if(!stored)return false;const [algorithm,salt,hash]=stored.split(":");if(algorithm!=="scrypt"||!salt||!hash)return false;
  const candidate=scryptSync(password,salt,64);const expected=Buffer.from(hash,"hex");return candidate.length===expected.length&&timingSafeEqual(candidate,expected);
}
export function createLegacySession(email:string){const payload=Buffer.from(JSON.stringify({email,exp:Date.now()+8*60*60*1000})).toString("base64url");return `legacy.${payload}.${sign(payload)}`;}
function readLegacy(value:string):AdminSession|null{const [,payload,signature]=value.split(".");if(!payload||!signature)return null;const expected=Buffer.from(sign(payload));const supplied=Buffer.from(signature);if(expected.length!==supplied.length||!timingSafeEqual(expected,supplied))return null;try{const data=JSON.parse(Buffer.from(payload,"base64url").toString());if(typeof data.email!=="string"||data.exp<=Date.now())return null;return {legacy:true,user:{user_id:"legacy-admin",email:data.email,full_name:"Legacy administrator",role:"super_admin",team:"customer-care",active:true,created_at:new Date(0).toISOString()}};}catch{return null;}}

export async function getAdminSession(){
  if(!secret())return null;const value=(await cookies()).get(COOKIE)?.value;if(!value)return null;
  if(value.startsWith("legacy."))return readLegacy(value);
  if(!adminConfig())return null;
  try{return await sessionFromToken(value);}catch{return null;}
}
export async function isAdmin(){return Boolean(await getAdminSession());}
export const adminCookie={name:COOKIE,options:{httpOnly:true,sameSite:"lax" as const,secure:process.env.NODE_ENV==="production",path:"/",maxAge:12*60*60}};
