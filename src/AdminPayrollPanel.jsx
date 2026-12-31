import { useCallback,useEffect,useState } from "react";
import { Banknote,RefreshCw,AlertCircle,LoaderCircle } from "lucide-react";
import { supabase } from "./supabase";
import "./AdminPeopleOperations.css";
const money=(v,c)=>{try{return new Intl.NumberFormat(undefined,{style:"currency",currency:c||"USD",maximumFractionDigits:2}).format(Number(v||0));}catch{return (c||"")+" "+Number(v||0).toFixed(2);}};
const dateText=v=>v?new Date(v+"T00:00:00").toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}):"—";
export default function AdminPayrollPanel(){
 const [rows,setRows]=useState([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const {data,error:loadError}=await supabase.rpc("get_my_team_salary_estimates");if(loadError)throw loadError;setRows(data||[]);}catch(e){setError(e?.message||"Could not calculate salary estimates.");}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 const currencies=[...new Set(rows.map(row=>row.salary_currency).filter(Boolean))];const total=rows.reduce((sum,row)=>sum+Number(row.calculated_gross||0),0);const totalLabel=currencies.length===1?money(total,currencies[0]):currencies.length>1?"Multiple currencies":"—";
 return <section className="people-ops"><div className="people-ops-heading"><div><span className="ca-eyebrow">PAYROLL CALCULATION</span><h1>Salary estimates</h1><p>Live calculations from employee salary settings and completed attendance.</p></div><button className="ca-filter-button" onClick={load} disabled={loading} aria-busy={loading}>{loading?<LoaderCircle size={14} className="spin"/>:<RefreshCw size={14}/>} {loading?"Loading…":"Refresh"}</button></div>
  <div className="people-ops-payroll-summary"><div><span>EMPLOYEES IN SCOPE</span><b>{rows.length}</b></div><div><span>CALCULATED GROSS TOTAL</span><b>{totalLabel}</b><small>Mixed currencies are not combined into a meaningful consolidated total.</small></div></div>
  {error&&<div className="people-ops-error"><AlertCircle size={16}/>{error}</div>}
  {loading?<div className="people-ops-empty" role="status" aria-live="polite"><LoaderCircle size={18} className="spin"/> Calculating live salary estimates…</div>:<div className="people-ops-table-wrap"><table className="people-ops-table"><thead><tr><th>Employee</th><th>Salary basis</th><th>Configured salary</th><th>Period</th><th>Hours</th><th>Gross estimate</th></tr></thead><tbody>{rows.map(row=><tr key={row.employee_id}><td><b>{row.employee_name}</b><small>{row.employee_code} · {row.designation}</small></td><td>{row.salary_basis}</td><td>{money(row.salary_amount,row.salary_currency)} / {row.salary_basis}</td><td>{dateText(row.period_start)} – {dateText(row.period_end)}</td><td>{Number(row.worked_hours||0).toFixed(2)}</td><td><b>{money(row.calculated_gross,row.salary_currency)}</b></td></tr>)}{!rows.length&&<tr><td colSpan={6}>{loading?"Calculating live salary estimates…":error?"Salary estimates unavailable.":"No active employees in your authorised scope."}</td></tr>}</tbody></table></div>}
  <p className="people-ops-disclaimer"><Banknote size={15}/> These are gross estimates, not approved payslips. Hourly pay uses completed attendance hours. Weekly/monthly pay is prorated by calendar days from the joining date. Taxes, overtime, deductions and paid/unpaid leave rules are not applied.</p>
 </section>;
}
