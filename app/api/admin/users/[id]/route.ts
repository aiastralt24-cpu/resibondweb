import { NextRequest,NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { adminRoles,canManageUsers,updateStaff,type AdminRole } from "@/lib/admin-users";
import { clean,enquiryTeams,type EnquiryTeam } from "@/lib/leads";

export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
  const session=await getAdminSession();if(!session||!canManageUsers(session.user))return NextResponse.json({error:"Forbidden."},{status:403});
  const {id}=await params;const body=await request.json().catch(()=>null);const full_name=clean(body?.full_name,120),role=clean(body?.role,30) as AdminRole,team=clean(body?.team,30) as EnquiryTeam;const active=body?.active===true;
  if(full_name.length<2||!adminRoles.includes(role)||!enquiryTeams.includes(team))return NextResponse.json({error:"Invalid team-member details."},{status:400});
  if(id===session.user.user_id&&(!active||role!=="super_admin"))return NextResponse.json({error:"You cannot remove your own administrator access."},{status:400});
  try{return NextResponse.json({ok:true,user:await updateStaff(id,{full_name,role,team,active})});}catch{return NextResponse.json({error:"Unable to update team member."},{status:503});}
}
