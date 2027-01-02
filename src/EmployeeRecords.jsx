import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { FileText, UploadCloud, Eye, CheckCircle2, AlertCircle, Landmark, Send, LoaderCircle, X } from "lucide-react";
import "./EmployeeRecords.css";

const DOCS = [
  ["address_proof","Address proof"],["educational_certificate","Educational certificates"],
  ["experience_certificate","Experience certificate"],["photo","Photograph"],
  ["identity_proof","Identity proof"],["other","Other supporting document"]
];
const MAX = 10 * 1024 * 1024;
const fmt = n => n < 1024*1024 ? Math.ceil(n/1024)+" KB" : (n/1024/1024).toFixed(1)+" MB";

export default function EmployeeRecords({ employee, mode="employee" }) {
  const isAdmin = mode === "admin";
  const [tab,setTab]=useState("documents");
  const [documents,setDocuments]=useState([]);
  const [bank,setBank]=useState(null);
  const [requests,setRequests]=useState([]);
  const [currencies,setCurrencies]=useState([]);
  const [loading,setLoading]=useState(true);
  const [uploading,setUploading]=useState("");
  const [saving,setSaving]=useState(false);
  const [requesting,setRequesting]=useState("");
  const [notice,setNotice]=useState(null);\n  const [requestResult,setRequestResult]=useState(null);
  const [preview,setPreview]=useState(null);
  const [bankForm,setBankForm]=useState({account_holder_name:"",bank_name:"",account_number:"",routing_code:"",iban:"",swift_bic:"",bank_branch:"",currency_code:""});
  const [selectedDocs,setSelectedDocs]=useState(["address_proof","educational_certificate","experience_certificate","photo"]);
  const [requestMessage,setRequestMessage]=useState("");

  const load=useCallback(async()=>{
    setLoading(true);
    try {
      const [d,b,r,cur]=await Promise.all([
        supabase.from("employee_hr_documents").select("id,document_type,file_name,storage_path,content_type,size_bytes,review_status,review_notes,uploaded_at").eq("employee_id",employee.id).order("uploaded_at",{ascending:false}),
        supabase.from("employee_bank_details").select("id,account_holder_name,bank_name,account_number,routing_code,iban,swift_bic,bank_branch,currency_code,status,review_notes,employee_submitted_at").eq("employee_id",employee.id).maybeSingle(),
        supabase.from("employee_hr_requests").select("id,request_type,requested_items,message,status,requested_at").eq("employee_id",employee.id).order("requested_at",{ascending:false}),
        supabase.from("currencies").select("code,name,symbol").eq("is_active",true).order("name")
      ]);
      if(d.error) throw d.error;
      if(b.error) throw b.error;
      if(r.error) throw r.error;
      setDocuments(d.data||[]);setBank(b.data||null);setRequests(r.data||[]);
      if(b.data) setBankForm({account_holder_name:b.data.account_holder_name||"",bank_name:b.data.bank_name||"",account_number:b.data.account_number||"",routing_code:b.data.routing_code||"",iban:b.data.iban||"",swift_bic:b.data.swift_bic||"",bank_branch:b.data.bank_branch||"",currency_code:b.data.currency_code||""});
    } catch(e){setNotice({type:"error",text:e.message||"Employee records could not be loaded."});}
    finally{setLoading(false);}
  },[employee.id]);
  useEffect(()=>{load();},[load]);

  const upload=async(type,file)=>{
    setNotice(null);
    if(!file)return;
    if(file.size<1||file.size>MAX){setNotice({type:"error",text:"Choose a PDF, JPG or PNG file up to 10 MB."});return;}
    if(!["application/pdf","image/jpeg","image/png"].includes(file.type)){setNotice({type:"error",text:"Only PDF, JPG and PNG files are accepted."});return;}
    setUploading(type);
    const path=employee.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^A-Za-z0-9._-]/g,"_");
    try{
      const {error:upErr}=await supabase.storage.from("employee-hr-records").upload(path,file,{upsert:false,contentType:file.type});
      if(upErr)throw upErr;
      const {data:userData}=await supabase.auth.getUser();
      const {error:dbErr}=await supabase.from("employee_hr_documents").insert({employee_id:employee.id,company_id:employee.company_id,document_type:type,file_name:file.name,storage_path:path,content_type:file.type,size_bytes:file.size,uploaded_by:userData.user.id});
      if(dbErr){await supabase.storage.from("employee-hr-records").remove([path]);throw dbErr;}
      setNotice({type:"success",text:"Document uploaded securely."});await load();
    }catch(e){setNotice({type:"error",text:e.message||"Upload failed. Please try again."});}
    finally{setUploading("");}
  };
  const openFile=async doc=>{
    setNotice(null);
    const {data,error}=await supabase.storage.from("employee-hr-records").createSignedUrl(doc.storage_path,60);
    if(error){setNotice({type:"error",text:error.message});return;}
    setPreview({url:data.signedUrl,name:doc.file_name,type:doc.content_type});
  };
  const saveBank=async e=>{
    e.preventDefault();setSaving(true);setNotice(null);
    try{
      const payload={employee_id:employee.id,company_id:employee.company_id,...bankForm,employee_submitted_at:new Date().toISOString()};
      const result=bank?.id?await supabase.from("employee_bank_details").update(payload).eq("id",bank.id):await supabase.from("employee_bank_details").insert(payload);
      if(result.error)throw result.error;
      setNotice({type:"success",text:"Bank details submitted securely for HR verification."});await load();
    }catch(e){setNotice({type:"error",text:e.message||"Bank details could not be saved."});}
    finally{setSaving(false);}
  };
  const sendRequest=async type=>{
    setRequesting(type);setRequestResult({status:"loading",title:"Sending secure HR request",message:"Creating or verifying employee portal access and delivering the email…"});
    try{
      const {data,error}=await supabase.functions.invoke("employee-hr-requests",{body:{employeeId:employee.id,requestType:type,requestedItems:type==="documents"?selectedDocs:[],message:requestMessage}});
      if(error)throw error;
      if(!data?.success||!data?.emailSent)throw new Error(data?.error||data?.emailError||"The request email could not be delivered.");
      setRequestResult({status:"success",title:"Request email sent",message:"The employee has received the HR request and secure portal access instructions.",requestId:data.requestId});
      setRequestMessage("");await load();
    }catch(e){setRequestResult({status:"error",title:"Request could not be sent",message:e.message||"The request could not be completed. No success has been recorded."});}
    finally{setRequesting("");}
  };
  const title=type=>DOCS.find(x=>x[0]===type)?.[1]||type;
  return <section className="ehr-wrap">
    <div className="ehr-tabs"><button className={tab==="documents"?"active":""} onClick={()=>setTab("documents")}><FileText size={14}/>Documents <span>{documents.length}</span></button><button className={tab==="bank"?"active":""} onClick={()=>setTab("bank")}><Landmark size={14}/>Bank details <span>{bank?.status||"—"}</span></button></div>
    {notice&&<div className={"ehr-alert "+notice.type}>{notice.type==="success"?<CheckCircle2 size={16}/>:<AlertCircle size={16}/>}<span>{notice.text}</span><button onClick={()=>setNotice(null)}><X size={14}/></button></div>}
    {loading?<div className="ehr-loading"><LoaderCircle className="ehr-spin" size={17}/> Loading secure employee records…</div>:tab==="documents"?<><div className="ehr-request-history">{requests.filter(r=>r.request_type==="documents"&&r.status==="pending").map(r=><div key={r.id}><b>HR requested documents</b><span>{(r.requested_items||[]).map(title).join(", ")}</span><small>{new Date(r.requested_at).toLocaleDateString()}</small></div>)}</div>
      <div className="ehr-section-head"><div><b>Employee documents</b><small>Private HR files · PDF, JPG or PNG · 10 MB maximum</small></div>{isAdmin&&<button className="ehr-action" disabled={!!requesting||!employee.email} onClick={()=>sendRequest("documents")}>{requesting==="documents"?<LoaderCircle size={14} className="ehr-spin"/>:<Send size={14}/>}Request documents</button>}</div>
      {isAdmin&&<div className="ehr-request-box"><b>Request required documents</b><div className="ehr-checks">{DOCS.map(([id,label])=><label key={id}><input type="checkbox" checked={selectedDocs.includes(id)} onChange={e=>setSelectedDocs(v=>e.target.checked?[...v,id]:v.filter(x=>x!==id))}/>{label}</label>)}</div><input value={requestMessage} onChange={e=>setRequestMessage(e.target.value)} placeholder="Optional note to employee"/><small>Sent to {employee.email||"No employee email address on record"}. The employee uploads after signing in to the employee portal.</small></div>}
      <div className="ehr-doc-grid">{DOCS.map(([id,label])=>{const items=documents.filter(d=>d.document_type===id);return <article className="ehr-doc-card" key={id}><div className="ehr-doc-icon"><FileText size={17}/></div><div className="ehr-doc-info"><b>{label}</b><small>{items.length?items.length+" file(s) uploaded":"No file uploaded"}</small></div>{<label className="ehr-upload" aria-label={"Upload "+label}>{uploading===id?<LoaderCircle size={15} className="ehr-spin"/>:<UploadCloud size={15}/>}<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={!!uploading} onChange={e=>{upload(id,e.target.files?.[0]);e.target.value="";}}/></label>}</article>;})}</div>
      {documents.length>0&&<div className="ehr-file-list">{documents.map(doc=><div className="ehr-file-row" key={doc.id}><FileText size={16}/><div><b>{doc.file_name}</b><small>{title(doc.document_type)} · {fmt(doc.size_bytes)} · {new Date(doc.uploaded_at).toLocaleDateString()}</small></div><span className={"ehr-status "+doc.review_status}>{doc.review_status}</span><button onClick={()=>openFile(doc)}><Eye size={14}/>Preview</button></div>)}</div>}
    </>:<>
      <div className="ehr-section-head"><div><b>Bank account information</b><small>Restricted payroll information · Visible only to you and authorised HR</small></div>{isAdmin&&<button className="ehr-action" disabled={!!requesting||!employee.email} onClick={()=>sendRequest("bank_details")}>{requesting==="bank_details"?<LoaderCircle size={14} className="ehr-spin"/>:<Send size={14}/>}Request bank details</button>}</div>
      {isAdmin?<div className="ehr-bank-read"><div><small>ACCOUNT HOLDER</small><b>{bank?.account_holder_name||"Not submitted"}</b></div><div><small>BANK</small><b>{bank?.bank_name||"—"}</b></div><div><small>ACCOUNT NUMBER</small><b>{bank?.account_number?"••••"+bank.account_number.slice(-4):"—"}</b></div><div><small>ROUTING / IFSC</small><b>{bank?.routing_code||"—"}</b></div><div><small>IBAN</small><b>{bank?.iban||"—"}</b></div><div><small>SWIFT / BIC</small><b>{bank?.swift_bic||"—"}</b></div><div><small>BRANCH</small><b>{bank?.bank_branch||"—"}</b></div><div><small>CURRENCY</small><b>{bank?.currency_code||"—"}</b></div><span className={"ehr-status "+(bank?.status||"pending")}>{bank?.status||"Not submitted"}</span></div>:<form className="ehr-bank-form" onSubmit={saveBank}><label>Account holder name<input required maxLength={120} value={bankForm.account_holder_name} onChange={e=>setBankForm(v=>({...v,account_holder_name:e.target.value}))}/></label><label>Bank name<input required maxLength={120} value={bankForm.bank_name} onChange={e=>setBankForm(v=>({...v,bank_name:e.target.value}))}/></label><label>Account number<input required maxLength={34} autoComplete="off" value={bankForm.account_number} onChange={e=>setBankForm(v=>({...v,account_number:e.target.value}))}/></label><label>Routing / IFSC / Sort code<input maxLength={40} value={bankForm.routing_code} onChange={e=>setBankForm(v=>({...v,routing_code:e.target.value}))}/></label><label>IBAN<input maxLength={34} value={bankForm.iban} onChange={e=>setBankForm(v=>({...v,iban:e.target.value.toUpperCase()}))}/></label><label>SWIFT / BIC<input maxLength={11} value={bankForm.swift_bic} onChange={e=>setBankForm(v=>({...v,swift_bic:e.target.value.toUpperCase()}))}/></label><label>Bank branch<input maxLength={120} value={bankForm.bank_branch} onChange={e=>setBankForm(v=>({...v,bank_branch:e.target.value}))}/></label><label>Account currency<select required value={bankForm.currency_code} onChange={e=>setBankForm(v=>({...v,currency_code:e.target.value}))}><option value="">Select currency</option>{currencies.map(c=><option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select></label><button className="ehr-action" disabled={saving}>{saving?<LoaderCircle size={14} className="ehr-spin"/>:<CheckCircle2 size={14}/>}Submit bank details</button></form>}
    </>}
    {requestResult&&<div className="ehr-result-backdrop" role="presentation"><section className={"ehr-result-modal "+requestResult.status} role="dialog" aria-modal="true" aria-labelledby="ehr-result-title">{requestResult.status==="loading"?<LoaderCircle className="ehr-result-icon ehr-spin" size={30}/>:requestResult.status==="success"?<CheckCircle2 className="ehr-result-icon" size={34}/>:<AlertCircle className="ehr-result-icon" size={34}/>}<h3 id="ehr-result-title">{requestResult.title}</h3><p>{requestResult.message}</p>{requestResult.requestId&&<small>Request reference: {requestResult.requestId}</small>}{requestResult.status!=="loading"&&<button className="ehr-action" onClick={()=>setRequestResult(null)}>Close</button>}</section></div>}
    {preview&&<div className="ehr-preview-backdrop" onMouseDown={()=>setPreview(null)}><div className="ehr-preview" onMouseDown={e=>e.stopPropagation()}><header><b>{preview.name}</b><button onClick={()=>setPreview(null)}><X size={17}/></button></header>{preview.type.startsWith("image/")?<img src={preview.url} alt={preview.name}/>:<iframe src={preview.url} title={preview.name}/>}</div></div>}
  </section>;
}
