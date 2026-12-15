import { NextRequest,NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { adminRoles,canManageUsers,inviteStaff,listStaff,type AdminRole } from "@/lib/admin-users";
import { clean,enquiryTeams,type EnquiryTeam } from "@/lib/leads";

export async function GET(){const session=await getAdminSession();if(!session||!canManageUsers(session.user))return NextResponse.json({error:"Forbidden."},{status:403});return NextResponse.json({users:await listStaff()});}
export async function POST(request:NextRequest){
  const session=await getAdminSession();if(!session||!canManageUsers(session.user))return NextResponse.json({error:"Forbidden."},{status:403});
  const body=await request.json().catch(()=>null);const email=clean(body?.email,160).toLowerCase(),full_name=clean(body?.full_name,120),role=clean(body?.role,30) as AdminRole,team=clean(body?.team,30) as EnquiryTeam;
  if(!/^\S+@\S+\.\S+$/.test(email)||full_name.length<2||!adminRoles.includes(role)||!enquiryTeams.includes(team))return NextResponse.json({error:"Please provide valid team-member details."},{status:400});
  try{return NextResponse.json({ok:true,user:await inviteStaff({email,full_name,role,team})},{status:201});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Unable to invite team member."},{status:503});}
}
