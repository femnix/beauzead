import { createClient } from "npm:@supabase/supabase-js@2";
const url=Deno.env.get("SUPABASE_URL")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const resend=Deno.env.get("RESEND_API_KEY")||"";
const from=Deno.env.get("RESEND_FROM_EMAIL")||"";
const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
const HR=new Set(["super_admin","company_admin","hr_manager"]);
const origins=new Set(["https://beauzead.com","https://www.beauzead.com"]);
const headers=(origin:string|null)=>({"Access-Control-Allow-Origin":origin&&origins.has(origin)?origin:"https://beauzead.com","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json"});
const reply=(body:Record<string,unknown>,status:number,h:HeadersInit)=>new Response(JSON.stringify(body),{status,headers:h});
Deno.serve(async req=>{
 const origin=req.headers.get("origin");const h=headers(origin);
 if(origin&&!origins.has(origin))return reply({error:"Origin not allowed."},403,h);
 if(req.method==="OPTIONS")return new Response("ok",{headers:h});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405,h);
 try{
  const token=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  if(!token)return reply({error:"Sign in as an authorised HR user."},401,h);
  const {data:auth,error:authErr}=await admin.auth.getUser(token);
  if(authErr||!auth.user)return reply({error:"Your session is invalid."},401,h);
  const {data:actor,error:actorErr}=await admin.from("user_profiles").select("id,role_code,company_id,is_active").eq("id",auth.user.id).maybeSingle();
  if(actorErr)throw actorErr;
  if(!actor?.is_active||!HR.has(actor.role_code))return reply({error:"You are not authorised to request employee records."},403,h);
  const body=await req.json();const employeeId=String(body.employeeId||"");const type=String(body.requestType||"");
  if(!/^[0-9a-f-]{36}$/i.test(employeeId)||!["documents","bank_details"].includes(type))return reply({error:"Invalid employee request."},400,h);
  const {data:employee,error:employeeErr}=await admin.from("employees").select("id,full_name,email,company_id").eq("id",employeeId).maybeSingle();
  if(employeeErr)throw employeeErr;
  if(!employee||!employee.email)return reply({error:"The employee does not have an email address on record."},404,h);
  if(actor.role_code!=="super_admin"&&(!actor.company_id||actor.company_id!==employee.company_id))return reply({error:"You cannot request information for this employee."},403,h);
  const items=Array.isArray(body.requestedItems)?body.requestedItems.map((x:unknown)=>String(x)).filter((x:string)=>/^(address_proof|educational_certificate|experience_certificate|photo|identity_proof|other)$/.test(x)).slice(0,6):[];
  if(type==="documents"&&!items.length)return reply({error:"Select at least one document to request."},400,h);
  const message=String(body.message||"").trim().slice(0,1000);
  const {data:request,error:saveErr}=await admin.from("employee_hr_requests").insert({employee_id:employee.id,company_id:employee.company_id,request_type:type,requested_items:items,message,requested_by:actor.id}).select("id").single();
  if(saveErr)throw saveErr;
  let emailSent=false;let emailError="";
  if(!resend||!from)emailError="Email service is not configured.";
  else{
   const labels:Record<string,string>={address_proof:"Address proof",educational_certificate:"Educational certificates",experience_certificate:"Experience certificate",photo:"Photograph",identity_proof:"Identity proof",other:"Other supporting document"};
   const list=type==="documents"?items.map(x=>labels[x]||x).join(", "):"Bank account details";
   const subject=type==="documents"?"Action required: submit your employment documents":"Action required: submit your bank details";
   const text="Dear "+employee.full_name+",\n\nHuman Resources at BEAUZEAD has requested: "+list+".\n\nSign in to https://beauzead.com/employee/dashboard and open My profile to submit the requested information.\n\n"+(message?"HR note: "+message+"\n\n":"")+"BEAUZEAD Human Resources";
   const html="<div style=\"font-family:Arial,sans-serif;color:#222;max-width:600px;margin:auto\"><h2 style=\"color:#9b792d\">BEAUZEAD · Human Resources</h2><p>Dear "+employee.full_name.replace(/[&<>"]/g," ") +",</p><p>Human Resources has requested: <b>"+list+"</b>.</p>"+(message?"<p>"+message.replace(/[&<>"]/g," ")+"</p>":"")+"<p>Please sign in to your employee portal and open <b>My profile</b>.</p><p><a href=\"https://beauzead.com/employee/dashboard\" style=\"display:inline-block;background:#D4AF37;color:#111;padding:12px 18px;text-decoration:none;font-weight:bold\">Open employee portal</a></p><p>BEAUZEAD Human Resources</p></div>";
   try{const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+resend,"Content-Type":"application/json"},body:JSON.stringify({from,to:[employee.email],subject,text,html})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(String(result?.message||"Email delivery failed."));emailSent=true;}catch(e){emailError=e instanceof Error?e.message:"Email delivery failed.";}
  }
  await admin.from("audit_events").insert({actor_id:actor.id,action:type==="documents"?"employee_documents_requested":"employee_bank_details_requested",target_type:"employee",target_id:employee.id,details:{request_id:request.id,email_sent:emailSent}});
  return reply({success:true,emailSent,emailError,requestId:request.id},emailSent?200:202,h);
 }catch(e){console.error("Employee HR request failed",e);return reply({error:e instanceof Error?e.message:"Request could not be completed."},500,h);}
});
