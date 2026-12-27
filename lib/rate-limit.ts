import { securityFailure } from "./security-events";
import { createHash } from "node:crypto";

const attempts=new Map<string,{count:number;reset:number}>();
function localAllow(key:string,limit:number,windowMs:number){const now=Date.now();const item=attempts.get(key);if(!item||item.reset<now){attempts.set(key,{count:1,reset:now+windowMs});return true;}if(item.count>=limit)return false;item.count+=1;return true;}

export async function allowRequest(key:string,limit=8,windowMs=60_000){
  const url=process.env.SUPABASE_URL;const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!serviceKey)return localAllow(key,limit,windowMs);
  const bucket=createHash("sha256").update(key).digest("hex");
  try{const response=await fetch(`${url}/rest/v1/rpc/check_rate_limit`,{method:"POST",headers:{apikey:serviceKey,Authorization:`Bearer ${serviceKey}`,"Content-Type":"application/json"},body:JSON.stringify({p_bucket_key:bucket,p_limit:limit,p_window_seconds:Math.max(1,Math.ceil(windowMs/1000))}),cache:"no-store"});if(!response.ok)throw new Error("Rate-limit service unavailable.");return await response.json() as boolean;}catch{securityFailure("rate_limit_degraded");return localAllow(key,limit,windowMs);}
}
