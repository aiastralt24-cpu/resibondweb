import { createHash, randomBytes } from "node:crypto";
import type { EnquiryTeam } from "@/lib/lead-options";
import { adminRoles,type AdminRole } from "@/lib/admin-options";

export { adminRoles } from "@/lib/admin-options";
export type { AdminRole } from "@/lib/admin-options";
export type AdminUser={user_id:string;email:string;full_name:string;role:AdminRole;team:EnquiryTeam;active:boolean;created_at:string};
export type AdminSession={user:AdminUser;legacy?:boolean};

export function adminConfig(){const url=process.env.SUPABASE_URL;const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;const anonKey=process.env.SUPABASE_ANON_KEY;return url&&serviceKey?{url,serviceKey,anonKey}:null;}
function headers(key:string){return {apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json"};}
export const sessionHash=(token:string)=>createHash("sha256").update(token).digest("hex");

async function rest<T>(path:string,init:RequestInit={}){
  const config=adminConfig();if(!config)throw new Error("Supabase admin storage is not configured.");
  const response=await fetch(`${config.url}/rest/v1/${path}`,{...init,headers:{...headers(config.serviceKey),...(init.headers||{})},cache:"no-store"});
  if(!response.ok)throw new Error(`Admin database request failed (${response.status}).`);
  return await response.json() as T;
}

export async function authenticateStaff(email:string,password:string){
  const config=adminConfig();if(!config?.anonKey)return null;
  const response=await fetch(`${config.url}/auth/v1/token?grant_type=password`,{method:"POST",headers:headers(config.anonKey),body:JSON.stringify({email,password}),cache:"no-store"});
  if(!response.ok)return null;
  const auth=await response.json() as {user?:{id?:string}};if(!auth.user?.id)return null;
  const profiles=await rest<AdminUser[]>(`admin_profiles?user_id=eq.${encodeURIComponent(auth.user.id)}&active=eq.true&select=*`);
  return profiles[0]||null;
}

export async function createStaffSession(user:AdminUser,meta:{ip?:string;userAgent?:string}){
  const token=randomBytes(32).toString("base64url");const expiresAt=new Date(Date.now()+12*60*60*1000).toISOString();
  await rest("admin_sessions",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({token_hash:sessionHash(token),user_id:user.user_id,expires_at:expiresAt,ip_address:meta.ip?.slice(0,120),user_agent:meta.userAgent?.slice(0,500)})});
  return token;
}

export async function sessionFromToken(token:string){
  const sessions=await rest<{user_id:string;expires_at:string}[]>(`admin_sessions?token_hash=eq.${sessionHash(token)}&revoked_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=user_id,expires_at&limit=1`);
  if(!sessions[0])return null;
  const profiles=await rest<AdminUser[]>(`admin_profiles?user_id=eq.${sessions[0].user_id}&active=eq.true&select=*`);
  return profiles[0]?{user:profiles[0]} satisfies AdminSession:null;
}

export async function revokeStaffSession(token:string){await rest(`admin_sessions?token_hash=eq.${sessionHash(token)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({revoked_at:new Date().toISOString()})});}
export async function listStaff(){if(!adminConfig())return [];return rest<AdminUser[]>("admin_profiles?select=*&order=created_at.asc");}
export async function updateStaff(userId:string,changes:Partial<Pick<AdminUser,"full_name"|"role"|"team"|"active">>){const rows=await rest<AdminUser[]>(`admin_profiles?user_id=eq.${encodeURIComponent(userId)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(changes)});return rows[0];}

export async function inviteStaff(input:{email:string;full_name:string;role:AdminRole;team:EnquiryTeam}){
  const config=adminConfig();if(!config)throw new Error("Supabase is not configured.");
  const response=await fetch(`${config.url}/auth/v1/invite`,{method:"POST",headers:headers(config.serviceKey),body:JSON.stringify({email:input.email}),cache:"no-store"});
  if(!response.ok)throw new Error(`Unable to invite user (${response.status}).`);
  const authUser=await response.json() as {id?:string};if(!authUser.id)throw new Error("Invite did not return a user.");
  const rows=await rest<AdminUser[]>("admin_profiles",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({user_id:authUser.id,...input})});return rows[0];
}

export async function recordLeadActivity(input:{leadType:"enquiries"|"tds_downloads";leadId:string;actor:AdminUser;action:string;changes:unknown}){await rest("lead_activities",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({lead_type:input.leadType,lead_id:input.leadId,actor_user_id:input.actor.user_id==="legacy-admin"?null:input.actor.user_id,actor_name:input.actor.full_name,action:input.action,changes:input.changes})});}
export async function listLeadActivities(leadType:"enquiries"|"tds_downloads",leadId:string){if(!adminConfig())return [];return rest<Array<{id:string;created_at:string;actor_name:string;action:string;changes:Record<string,unknown>}>>(`lead_activities?lead_type=eq.${leadType}&lead_id=eq.${encodeURIComponent(leadId)}&select=*&order=created_at.desc&limit=100`);}

export function canManageUsers(user:AdminUser){return user.role==="super_admin";}
export function canEditLeads(user:AdminUser){return user.role!=="viewer";}
export function canAccessTeam(user:AdminUser,team:string|undefined){return user.role==="super_admin"||user.role==="manager"||!team||team===user.team;}
