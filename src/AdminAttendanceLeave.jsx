import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock3, Check, X, RefreshCw, AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { supabase } from "./supabase";
import "./AdminPeopleOperations.css";

const dateText=value=>value?new Date(value+"T00:00:00").toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}):"—";
const dateTime=value=>value?new Date(value).toLocaleString(undefined,{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"—";
const duration=value=>value==null?"Open":Math.floor(Number(value)/3600)+"h "+String(Math.floor(Number(value)%3600/60)).padStart(2,"0")+"m";

export default function AdminAttendanceLeave({profile}){
 const [tab,setTab]=useState("leave");
 const [attendance,setAttendance]=useState([]);
 const [leaves,setLeaves]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState("");
 const [notice,setNotice]=useState("");
 const [notes,setNotes]=useState({});
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const [a,l]=await Promise.all([
    supabase.from("attendance_records").select("id,attendance_date,clock_in_at,clock_out_at,worked_seconds,employee:employees(full_name,employee_code,job_title,company:companies(name),branch:branches(name))").order("attendance_date",{ascending:false}).limit(250),
    supabase.from("leave_requests").select("id,employee_id,leave_type_code,start_date,end_date,reason,status,created_at,reviewer_note,employee:employees(full_name,employee_code,job_title,company:companies(name),branch:branches(name)),leave_type:leave_types(name)").order("created_at",{ascending:false}).limit(250)
   ]);
   if(a.error||l.error)throw new Error(a.error?.message||l.error?.message||"Could not load people operations.");
   setAttendance(a.data||[]);setLeaves(l.data||[]);
  }catch(e){setError(e?.message||"Could not load people operations.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{load();},[load]);
 const review=async(row,status)=>{
  setBusy(row.id);setNotice("");setError("");
  try{
   const {data,error:updateError}=await supabase.from("leave_requests").update({
    status,reviewer_id:profile.id,reviewed_at:new Date().toISOString(),reviewer_note:(notes[row.id]||"").trim()||null
   }).eq("id",row.id).eq("status","pending").select("id").maybeSingle();
   if(updateError)throw updateError;
   if(!data)throw new Error("This leave request has already been reviewed. Refresh the records.");
   setNotice("Leave request "+status+".");
   await load();
  }catch(e){setNotice(e?.message||"Could not update the leave request.");}
  finally{setBusy("");}
 };
 const pending=leaves.filter(row=>row.status==="pending").length;
 return <section className="people-ops">
  <div className="people-ops-heading"><div><span className="ca-eyebrow">WORKFORCE OPERATIONS</span><h1>Attendance & leave</h1><p>Review server-recorded attendance and action employee leave requests.</p></div><button className="ca-filter-button" onClick={load} disabled={loading} aria-busy={loading}>{loading?<LoaderCircle size={14} className="spin"/>:<RefreshCw size={14}/>} {loading?"Loading…":"Refresh"}</button></div>
  <div className="people-ops-tabs"><button className={tab==="leave"?"active":""} onClick={()=>setTab("leave")}>Leave requests <b>{pending}</b></button><button className={tab==="attendance"?"active":""} onClick={()=>setTab("attendance")}>Attendance records</button></div>
  {notice&&<div className="people-ops-notice"><CheckCircle2 size={15}/>{notice}</div>}
  {error&&<div className="people-ops-error"><AlertCircle size={16}/>{error}</div>}
  {loading?<div className="people-ops-empty" role="status" aria-live="polite"><LoaderCircle size={18} className="spin"/> Loading live records from Supabase…</div>:tab==="leave"?(
   <div className="people-ops-list">{leaves.map(row=><article className="people-ops-card" key={row.id}>
    <div className="people-ops-card-top"><div><b>{row.employee?.full_name||"Employee"}</b><small>{row.employee?.employee_code||"—"} · {row.employee?.job_title||"—"} · {row.employee?.branch?.name||"Branch not set"}</small></div><span className={"people-ops-status "+row.status}>{row.status}</span></div>
    <div className="people-ops-leave-facts"><div><small>LEAVE TYPE</small><b>{row.leave_type?.name||row.leave_type_code}</b></div><div><small>DATES</small><b>{dateText(row.start_date)} – {dateText(row.end_date)}</b></div><div><small>SUBMITTED</small><b>{dateTime(row.created_at)}</b></div></div>
    <p className="people-ops-reason">{row.reason}</p>
    {row.status==="pending"?<><label className="people-ops-note">HR review note<input value={notes[row.id]||""} maxLength={1000} onChange={e=>setNotes(v=>({...v,[row.id]:e.target.value}))} placeholder="Optional note to employee"/></label><div className="people-ops-actions"><button disabled={busy===row.id} className="reject" onClick={()=>review(row,"rejected")}><X size={14}/>Reject</button><button disabled={busy===row.id} className="approve" onClick={()=>review(row,"approved")}><Check size={14}/>{busy===row.id?"Saving…":"Approve"}</button></div></>:row.reviewer_note&&<small className="people-ops-review-note">HR note: {row.reviewer_note}</small>}
   </article>)}{!leaves.length&&<div className="people-ops-empty">No leave requests have been submitted.</div>}</div>
  ):<div className="people-ops-table-wrap"><table className="people-ops-table"><thead><tr><th>Employee</th><th>Date (UTC)</th><th>Clock in</th><th>Clock out</th><th>Worked</th><th>Branch</th></tr></thead><tbody>{attendance.map(row=><tr key={row.id}><td><b>{row.employee?.full_name||"—"}</b><small>{row.employee?.employee_code||"—"}</small></td><td>{dateText(row.attendance_date)}</td><td>{dateTime(row.clock_in_at)}</td><td>{dateTime(row.clock_out_at)}</td><td>{duration(row.worked_seconds)}</td><td>{row.employee?.branch?.name||"—"}</td></tr>)}{!attendance.length&&<tr><td colSpan={6}>No attendance records have been recorded.</td></tr>}</tbody></table></div>}
 </section>;
}
