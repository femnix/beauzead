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
Deno.serve(async req => {
 const origin=req.headers.get("origin"), h=headers(origin);
 if(origin&&!origins.has(origin)) return reply({error:"Origin not allowed."},403,h);
 if(req.method==="OPTIONS") return new Response("ok",{headers:h});
 if(req.method!=="POST") return reply({error:"Method not allowed."},405,h);
 let savedRequestId:string|null=null;
 try {
  const token=(req.headers.get("authorization")||"").replace(/^Bearer\\s+/i,"");
  if(!token) return reply({error:"Sign in as an authorised HR user."},401,h);
  const {data:auth,error:authErr}=await admin.auth.getUser(token);
  if(authErr||!auth.user) return reply({error:"Your session is invalid."},401,h);
  const {data:actor,error:actorErr}=await admin.from("user_profiles").select("id,role_code,company_id,branch_id,is_active").eq("id",auth.user.id).maybeSingle();
  if(actorErr) throw actorErr;
  if(!actor?.is_active||!HR.has(actor.role_code)) return reply({error:"You are not authorised to request employee records."},403,h);
  const body=await req.json(), employeeId=String(body.employeeId||""), type=String(body.requestType||"");
  if(!/^[0-9a-f-]{36}$/i.test(employeeId)||!["documents","bank_details"].includes(type)) return reply({error:"Invalid employee request."},400,h);
  const {data:employee,error:employeeErr}=await admin.from("employees").select("id,full_name,email,employee_code,company_id,branch_id,department_id,status").eq("id",employeeId).maybeSingle();
  if(employeeErr) throw employeeErr;
  if(!employee||employee.status!=="active") return reply({error:"The employee record is unavailable or inactive."},404,h);
  if(!employee.email) return reply({error:"The employee does not have an email address on record."},422,h);
  if(actor.role_code!=="super_admin"&&(!actor.company_id||actor.company_id!==employee.company_id||(actor.role_code!=="company_admin"&&actor.branch_id&&actor.branch_id!==employee.branch_id))) return reply({error:"You cannot request information for this employee."},403,h);
  if(!resend||!from) return reply({error:"Email delivery is not configured. No request was created."},503,h);

  const {data:profiles,error:profileErr}=await admin.from("user_profiles").select("id,user_id,auth_email,role_code,is_active").eq("employee_id",employee.id).maybeSingle();
  if(profileErr) throw profileErr;
  let userId="",authEmail="",createdUserId:string|null=null,accountCreated=false;
  if(profiles) {
   if(profiles.role_code!=="employee"||!profiles.is_active||!profiles.auth_email) return reply({error:"The linked employee account is inactive or incomplete. HR must resolve it before sending a request."},409,h);
   userId=profiles.user_id;authEmail=profiles.auth_email;
  } else {
   if(!employee.employee_code) return reply({error:"Assign an employee ID before creating portal access."},422,h);
   userId=String(employee.employee_code).trim().toUpperCase();authEmail=userId.toLowerCase()+"@users.beauzead.com";
   const secret=Array.from(crypto.getRandomValues(new Uint8Array(48)),b=>b.toString(16).padStart(2,"0")).join("");
   const {data:created,error:createErr}=await admin.auth.admin.createUser({email:authEmail,password:secret,email_confirm:true,user_metadata:{display_name:employee.full_name},app_metadata:{role_code:"employee"}});
   if(createErr) throw createErr;
   createdUserId=created.user.id;
   const {error:insertErr}=await admin.from("user_profiles").insert({id:createdUserId,user_id:userId,auth_email:authEmail,full_name:employee.full_name,role_code:"employee",company_id:employee.company_id,branch_id:employee.branch_id,department_id:employee.department_id,employee_id:employee.id,is_active:true,must_change_password:true});
   if(insertErr){await admin.auth.admin.deleteUser(createdUserId);throw insertErr;}
   accountCreated=true;
  }
  const portalUrl=String(config.employee_portal_url||Deno.env.get("EMPLOYEE_PORTAL_URL")||"https://beauzead.com/employee/dashboard");
  const {data:linkData,error:linkErr}=await admin.auth.admin.generateLink({type:"recovery",email:authEmail,options:{redirectTo:portalUrl}});
  if(linkErr||!linkData?.properties?.action_link) {
   if(createdUserId){await admin.from("user_profiles").delete().eq("id",createdUserId);await admin.auth.admin.deleteUser(createdUserId);}
   throw linkErr||new Error("Could not generate a secure password setup link.");
  }
  const {data:settings,error:settingsError}=await admin.from("hr_system_settings").select("setting_key,setting_value").in("setting_key",["employee_document_types","employee_portal_url"]);
  if(settingsError) throw settingsError;
  const config=Object.fromEntries((settings||[]).map((row:any)=>[row.setting_key,row.setting_value]));
  const configuredTypes=Array.isArray(config.employee_document_types)?config.employee_document_types:[];
  const items=Array.isArray(body.requestedItems)?body.requestedItems.map((x:unknown)=>String(x)):[];
  if(type==="documents"&&(!items.length||items.some((x:string)=>!configuredTypes.some((entry:any)=>entry.code===x)))) return reply({error:"Select valid document types configured by Human Resources."},422,h);
  const message=String(body.message||"").trim().slice(0,1000);
  const {data:request,error:saveErr}=await admin.from("employee_hr_requests").insert({employee_id:employee.id,company_id:employee.company_id,request_type:type,requested_items:type==="documents"?items:[],message,requested_by:actor.id}).select("id").single();
  if(saveErr) throw saveErr;
  savedRequestId=request.id;
  const labels=new Map(configuredTypes.map((entry:any)=>[entry.code,entry.label]));
  const requested=type==="documents"?items.map((x:string)=>String(labels.get(x)||x)).join(", "):"Bank account details";
  const subject=type==="documents"?"Action required: submit your employment documents":"Action required: submit your bank details";
  const clean=(v:string)=>v.replace(/[&<>"]/g," ");
  const setup=linkData.properties.action_link;
  const html=`<div style="font-family:Arial,sans-serif;color:#222;max-width:600px;margin:auto"><h2 style="color:#9b792d">BEAUZEAD · Human Resources</h2><p>Dear ${clean(employee.full_name)},</p><p>HR has requested: <b>${requested}</b>.</p>${message?`<p>HR note: ${clean(message)}</p>`:""}<h3>Your employee portal access</h3><p>User ID: <b>${userId}</b></p><p>Use this secure, single-use link to set your password:</p><p><a href="${setup}" style="display:inline-block;background:#171717;color:#fff;padding:12px 18px;text-decoration:none">Set up portal password</a></p><p>Then sign in at <a href="${portalUrl}">the employee portal</a>.</p><p>BEAUZEAD Human Resources</p></div>`;
  const text=`Dear ${employee.full_name},\\nHR requested: ${requested}.\\nUser ID: ${userId}\\nSet your password using this single-use link: ${setup}\\nPortal: ${portalUrl}\\n${message}\\nBEAUZEAD Human Resources`;
  const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+resend,"Content-Type":"application/json"},body:JSON.stringify({from,to:[employee.email],subject,text,html})});
  const result=await sent.json().catch(()=>({}));
  if(!sent.ok){await admin.from("employee_hr_requests").delete().eq("id",savedRequestId);savedRequestId=null;throw new Error(String(result?.message||"Email delivery failed; HR request was rolled back."));}
  await admin.from("audit_events").insert({actor_id:actor.id,action:type==="documents"?"employee_documents_requested":"employee_bank_details_requested",target_type:"employee",target_id:employee.id,details:{request_id:request.id,email_sent:true,login_created:accountCreated,user_id:userId}});
  return reply({success:true,emailSent:true,requestId:request.id,accountCreated},200,h);
 } catch(e) {
  console.error("Employee HR request failed",e);
  return reply({success:false,error:e instanceof Error?e.message:"Request could not be completed."},500,h);
 }
});