import { canEditLeads, leadScope, type LeadTableName } from "./lead-access";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { EnquiryCategory, EnquiryTeam, LeadPriority, LeadStatus } from "@/lib/lead-options";
import type { AdminUser } from "@/lib/admin-users";

export { enquiryCategories, enquiryTeams, leadPriorities, leadStatuses } from "@/lib/lead-options";
export type { EnquiryCategory, EnquiryTeam, LeadPriority, LeadStatus } from "@/lib/lead-options";
export type EnquiryInput = { name:string; mobile:string; email?:string; city?:string; user_type?:string; product_slug?:string; application:string; source:string; consent_at:string; enquiry_category:EnquiryCategory; priority:LeadPriority; assigned_team:EnquiryTeam };
export type TdsInput = { name:string; mobile:string; product_slug:string; source:string; consent_at:string };
export type LeadRecord = Record<string, string | undefined> & { id:string; created_at:string; status:LeadStatus; notes:string; priority?:LeadPriority; enquiry_category?:EnquiryCategory; assigned_team?:EnquiryTeam; assigned_to?:string; next_follow_up?:string; last_contacted_at?:string };
export type LeadChanges = { status?:LeadStatus; notes?:string; priority?:LeadPriority; assigned_team?:EnquiryTeam; assigned_to?:string|null; next_follow_up?:string|null; last_contacted_at?:string|null };

const localFile = path.join(process.cwd(), ".data", "resibond-leads.json");
function supabaseConfig(){const url=process.env.SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;return url&&key?{url,key}:null;}
function headers(key:string){return {apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json"};}
async function localData():Promise<{enquiries:LeadRecord[];tds_downloads:LeadRecord[]}>{try{return JSON.parse(await fs.readFile(localFile,"utf8"));}catch{return {enquiries:[],tds_downloads:[]};}}

async function insert(table:"enquiries"|"tds_downloads",input:EnquiryInput|TdsInput){
  const config=supabaseConfig();
  if(config){
    const submit=async(payload:EnquiryInput|TdsInput)=>fetch(`${config.url}/rest/v1/${table}`,{method:"POST",headers:{...headers(config.key),Prefer:"return=representation"},body:JSON.stringify(payload),cache:"no-store"});
    let response=await submit(input);
    if(!response.ok&&table==="enquiries"){
      const detail=await response.clone().text();
      const schemaMismatch=response.status===400&&/(schema cache|column|enquiry_category|priority|assigned_team)/i.test(detail);
      if(schemaMismatch){
        const {enquiry_category:_category,priority:_priority,assigned_team:_team,...legacyInput}=input as EnquiryInput;
        response=await submit(legacyInput as EnquiryInput);
      }
    }
    if(!response.ok){const detail=await response.text();console.error("Lead database rejected submission.",{table,status:response.status,detail:detail.slice(0,500)});throw new Error(`Lead database rejected submission (${response.status}).`);}
    return (await response.json())[0] as LeadRecord;
  }
  if(process.env.NODE_ENV==="production")throw new Error("Lead database is not configured.");
  const data=await localData();const record={...input,id:randomUUID(),created_at:new Date().toISOString(),status:"new",notes:""} as LeadRecord;data[table].unshift(record);await fs.mkdir(path.dirname(localFile),{recursive:true});await fs.writeFile(localFile,JSON.stringify(data,null,2));return record;
}

export const createEnquiry=(input:EnquiryInput)=>insert("enquiries",input);
export const createTdsLead=(input:TdsInput)=>insert("tds_downloads",input);
function teamFilter(scope: NonNullable<ReturnType<typeof leadScope>>) {
  return scope === "all" ? "" : `&assigned_team=eq.${encodeURIComponent(scope)}`;
}

export async function listLeads(table: LeadTableName, actor: AdminUser) {
  const scope = leadScope(table, actor);
  if (!scope) return [];
  const config = supabaseConfig();
  if (config) {
    const response = await fetch(`${config.url}/rest/v1/${table}?select=*&order=created_at.desc&limit=500${teamFilter(scope)}`,
      { headers: headers(config.key), cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load leads.");
    return await response.json() as LeadRecord[];
  }
  if (process.env.NODE_ENV === "production") throw new Error("Lead database is not configured.");
  const rows = (await localData())[table];
  return rows.filter(row => scope === "all" || row.assigned_team === scope);
}

export async function getLead(table: LeadTableName, id: string, actor: AdminUser) {
  const scope = leadScope(table, actor);
  if (!scope) return null;
  const config = supabaseConfig();
  if (config) {
    const response = await fetch(`${config.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}&select=*&limit=1${teamFilter(scope)}`,
      { headers: headers(config.key), cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load lead.");
    return (await response.json() as LeadRecord[])[0] ?? null;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Lead database is not configured.");
  return (await localData())[table].find(row => row.id === id && (scope === "all" || row.assigned_team === scope)) ?? null;
}

export async function updateLead(table: LeadTableName, id: string, changes: LeadChanges, actor: AdminUser) {
  const scope = leadScope(table, actor);
  if (!scope || !canEditLeads(actor)) return null;
  if (scope !== "all" && "assigned_team" in changes && changes.assigned_team !== scope) return null;
  const config = supabaseConfig();
  if (config) {
    // Recheck ownership in the mutation itself in case another user transferred the lead.
    const response = await fetch(`${config.url}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}${teamFilter(scope)}`, {
      method: "PATCH", headers: { ...headers(config.key), Prefer: "return=representation" },
      body: JSON.stringify(changes), cache: "no-store",
    });
    if (!response.ok) throw new Error("Unable to update lead.");
    return (await response.json() as LeadRecord[])[0] ?? null;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Lead database is not configured.");
  const data = await localData();
  const index = data[table].findIndex(row => row.id === id && (scope === "all" || row.assigned_team === scope));
  if (index < 0) return null;
  data[table][index] = { ...data[table][index], ...changes } as LeadRecord;
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(data, null, 2));
  return data[table][index];
}

export function routeEnquiry(category:EnquiryCategory){const routing:Record<EnquiryCategory,{team:EnquiryTeam;priority:LeadPriority}>={"product-selection":{team:"technical",priority:"normal"},"technical-support":{team:"technical",priority:"high"},"project-specification":{team:"sales",priority:"high"},"dealer-distributor":{team:"distribution",priority:"normal"},"product-availability":{team:"sales",priority:"normal"},"technical-document":{team:"technical",priority:"normal"},complaint:{team:"quality",priority:"urgent"},general:{team:"customer-care",priority:"normal"}};return routing[category];}
export function clean(value:unknown,max=200){return typeof value==="string"?value.trim().slice(0,max):"";}
export function validMobile(value:string){return /^\+?[0-9][0-9\s-]{6,18}$/.test(value);}
