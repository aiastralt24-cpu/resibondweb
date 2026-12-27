import { trackAudit } from "@/lib/security-events";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { canEditLeads, hasGlobalLeadAccess } from "@/lib/lead-access";
import { listLeadActivities, recordLeadActivity } from "@/lib/admin-users";
import { clean, enquiryTeams, getLead, leadPriorities, leadStatuses, updateLead, type EnquiryTeam, type LeadChanges, type LeadPriority, type LeadStatus } from "@/lib/leads";

function tableFor(type:string){return type==="enquiries"?"enquiries" as const:type==="tds-downloads"?"tds_downloads" as const:null;}
export async function GET(_:NextRequest,{params}:{params:Promise<{type:string;id:string}>}){
  const session=await getAdminSession();if(!session)return NextResponse.json({error:"Unauthorized."},{status:401});
  const {type,id}=await params;const table=tableFor(type);if(!table)return NextResponse.json({error:"Unknown lead type."},{status:404});
  const lead=await getLead(table,id,session.user);if(!lead)return NextResponse.json({error:"Lead not found."},{status:404});
  return NextResponse.json({activities:await listLeadActivities(table,id)});
}
export async function PATCH(request:NextRequest,{params}:{params:Promise<{type:string;id:string}>}){
  const session=await getAdminSession();if(!session)return NextResponse.json({error:"Unauthorized."},{status:401});
  if(!canEditLeads(session.user))return NextResponse.json({error:"Your role has read-only access."},{status:403});
  const {type,id}=await params;const table=tableFor(type);if(!table)return NextResponse.json({error:"Unknown lead type."},{status:404});
  const existing=await getLead(table,id,session.user);if(!existing)return NextResponse.json({error:"Lead not found."},{status:404});
  const body=await request.json().catch(()=>null);const status=clean(body?.status,30) as LeadStatus;if(!leadStatuses.includes(status))return NextResponse.json({error:"Invalid status."},{status:400});
  const changes:LeadChanges={status,notes:clean(body?.notes,2000)};
  if(table==="enquiries"){
    const priority=clean(body?.priority,20) as LeadPriority;const assignedTeam=clean(body?.assigned_team,30) as EnquiryTeam;if(!leadPriorities.includes(priority)||!enquiryTeams.includes(assignedTeam))return NextResponse.json({error:"Invalid workflow value."},{status:400});
    if(!hasGlobalLeadAccess(session.user)&&assignedTeam!==session.user.team)return NextResponse.json({error:"Only managers can transfer enquiries between teams."},{status:403});
    changes.priority=priority;changes.assigned_team=assignedTeam;changes.assigned_to=clean(body?.assigned_to,120)||null;
    const followUp=clean(body?.next_follow_up,40);const followUpDate=followUp?new Date(followUp):null;if(followUpDate&&Number.isNaN(followUpDate.getTime()))return NextResponse.json({error:"Invalid follow-up date."},{status:400});changes.next_follow_up=followUpDate?followUpDate.toISOString():null;
    if(status==="contacted"&&!existing.last_contacted_at)changes.last_contacted_at=new Date().toISOString();
  }
  try{const lead=await updateLead(table,id,changes,session.user);if(!lead)return NextResponse.json({error:"Lead not found."},{status:404});await trackAudit("lead", () => recordLeadActivity({leadType:table,leadId:id,actor:session.user,action:"lead_updated",changes}));return NextResponse.json({ok:true,lead});}catch{return NextResponse.json({error:"Unable to update lead."},{status:503});}
}
