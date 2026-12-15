import { NextRequest, NextResponse } from "next/server";
import { notifyNewEnquiry } from "@/lib/enquiry-notifications";
import { allowRequest } from "@/lib/rate-limit";
import { clean, createEnquiry, enquiryCategories, routeEnquiry, validMobile, type EnquiryCategory } from "@/lib/leads";

export async function POST(request:NextRequest){
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]||"local";
  if(!await allowRequest(`enquiry:${ip}`,5))return NextResponse.json({error:"Too many attempts. Please try again shortly."},{status:429});
  const body=await request.json().catch(()=>null);if(!body)return NextResponse.json({error:"Invalid request."},{status:400});
  const name=clean(body.name,100),mobile=clean(body.mobile,20),application=clean(body.application,2000);
  const requestedCategory=clean(body.category,60) as EnquiryCategory;
  const category=enquiryCategories.includes(requestedCategory)?requestedCategory:"general";
  if(name.length<2||!validMobile(mobile)||application.length<3||body.website)return NextResponse.json({error:"Please provide a valid name, mobile number and application."},{status:400});
  const routing=routeEnquiry(category);
  try{
    const lead=await createEnquiry({name,mobile,email:clean(body.email,160)||undefined,city:clean(body.city,100)||undefined,user_type:clean(body.userType,80)||undefined,product_slug:clean(body.product,100)||undefined,application,source:clean(body.source,120)||"website",consent_at:new Date().toISOString(),enquiry_category:category,priority:routing.priority,assigned_team:routing.team});
    await notifyNewEnquiry(lead).catch((error)=>console.error("Enquiry saved but notification failed.",error));
    return NextResponse.json({ok:true,id:lead.id},{status:201});
  }catch(error){console.error("Enquiry submission failed.",error);return NextResponse.json({error:"We could not save the enquiry. Please try again."},{status:503});}
}
