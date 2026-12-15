import { NextRequest, NextResponse } from "next/server";
import { clean, createTdsLead, validMobile } from "@/lib/leads";
import { getProductBySlug } from "@/lib/catalog-data";
import { allowRequest } from "@/lib/rate-limit";
export async function POST(request:NextRequest){
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]||"local";
  if(!await allowRequest(`tds:${ip}`,10))return NextResponse.json({error:"Too many attempts. Please try again shortly."},{status:429});
  const body=await request.json().catch(()=>null);const name=clean(body?.name,100),mobile=clean(body?.mobile,20),slug=clean(body?.product,100),product=await getProductBySlug(slug);
  if(name.length<2||!validMobile(mobile)||!product?.tdsUrl||body?.website||body?.contactConsent!=="yes")return NextResponse.json({error:"Please provide valid details and confirm consent."},{status:400});
  let leadCaptured=true;
  try{await createTdsLead({name,mobile,product_slug:slug,source:clean(body.source,120)||"product-page",consent_at:new Date().toISOString()});}
  catch(error){leadCaptured=false;console.error("TDS lead capture failed; document delivery continued.",error);}
  return NextResponse.json({ok:true,downloadUrl:product.tdsUrl,fileName:`resibond-${slug}-tds.pdf`,leadCaptured});
}
