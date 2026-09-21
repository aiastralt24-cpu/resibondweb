import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { listLeads } from "@/lib/leads";

const csv=(value:unknown)=>`"${String(value??"").replaceAll('"','""')}"`;
export async function GET(_:Request,{params}:{params:Promise<{type:string}>}){
  const session=await getAdminSession();if(!session)return NextResponse.json({error:"Unauthorized."},{status:401});
  const {type}=await params;const table=type==="enquiries"?"enquiries":type==="tds-downloads"?"tds_downloads":null;
  if(!table)return NextResponse.json({error:"Unknown lead type."},{status:404});
  const rows=await listLeads(table,session.user);const columns=table==="enquiries"?["created_at","name","mobile","email","city","user_type","enquiry_category","product_slug","application","source","priority","assigned_team","assigned_to","status","next_follow_up","last_contacted_at","notes"]:["created_at","name","mobile","product_slug","source","status","notes"];
  const content=[columns.join(","),...rows.map((row)=>columns.map((key)=>csv(row[key])).join(","))].join("\n");
  return new NextResponse(content,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="resibond-${type}.csv"`}});
}
