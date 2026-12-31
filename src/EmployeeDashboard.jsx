import { useEffect, useState } from "react";
import { CalendarDays, CircleUserRound, Clock3, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { supabase } from "./supabase";
import "./EmployeeDashboard.css";

const money = (amount, currency) => {
  if (amount == null) return "Not set";
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD", maximumFractionDigits: 2 }).format(Number(amount)); }
  catch { return (currency || "") + " " + Number(amount).toLocaleString(); }
};

export default function EmployeeDashboard({ profile }) {
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let current = true;
    const load = async () => {
      setLoading(true); setError("");
      const { data, error: loadError } = await supabase.from("employees")
        .select("id,employee_code,full_name,email,phone,job_title,joining_date,compensation_amount,compensation_currency,compensation_frequency,status,company_id,branch_id,department_id,company:companies(name),branch:branches(name)")
        .eq("id", profile.employee_id).maybeSingle();
      if (!current) return;
      if (loadError || !data) setError(loadError?.message || "Your employee record could not be found.");
      else setEmployee(data);
      setLoading(false);
    };
    load();
    return () => { current = false; };
  }, [profile.employee_id]);

  const signOut = async () => { await supabase.auth.signOut(); window.location.assign("/sign-in"); };
  const nav = [{ id: "overview", label: "Overview", icon: Clock3 }, { id: "profile", label: "My profile", icon: CircleUserRound }];

  return (
    <div className="employee-dashboard">
      <aside className={sidebarOpen ? "employee-sidebar is-open" : "employee-sidebar"}>
        <div className="employee-brand"><img src="/beauzead-wordmark.png" alt="BEAUZEAD"/><span>EMPLOYEE PORTAL</span></div>
        <div className="employee-nav-label">WORKSPACE</div>
        <nav>{nav.map(item => {const Icon=item.icon;return <button key={item.id} className={section===item.id?"active":""} onClick={()=>{setSection(item.id);setSidebarOpen(false);}}><Icon size={17}/>{item.label}</button>;})}</nav>
        <div className="employee-sidebar-bottom"><div className="employee-secure"><ShieldCheck size={16}/><span>Secure employee access</span></div><button className="employee-logout" onClick={signOut}><LogOut size={16}/>Sign out</button></div>
      </aside>
      {sidebarOpen && <button className="employee-sidebar-scrim" aria-label="Close navigation" onClick={()=>setSidebarOpen(false)}/>}
      <main className="employee-main">
        <header className="employee-topbar"><button className="employee-menu-button" onClick={()=>setSidebarOpen(value=>!value)} aria-label="Toggle navigation">{sidebarOpen?<X size={20}/>:<Menu size={20}/>}</button><div><span>BEAUZEAD LTD</span><b>Employee workspace</b></div><button className="employee-top-signout" onClick={signOut}><LogOut size={15}/>Sign out</button></header>
        <div className="employee-content">
          <div className="employee-welcome"><div><span className="employee-eyebrow">EMPLOYEE PORTAL</span><h1>{section==="profile"?"My profile":("Welcome, "+(profile.full_name || "Employee"))}</h1><p>{section==="profile"?"Review your employment information and personal details.":"Your employment information and account overview."}</p></div><div className="employee-avatar">{(profile.full_name||"E").trim().charAt(0).toUpperCase()}</div></div>
          {loading ? <div className="employee-loading">Loading your employee information…</div> : error ? <div className="employee-error">{error}</div> : employee && (
            <>
              {section==="overview" ? (
                <>
                  <div className="employee-stat-grid">
                    <article><span>EMPLOYEE ID</span><b>{employee.employee_code}</b><small>Official employee reference</small></article>
                    <article><span>DESIGNATION</span><b>{employee.job_title}</b><small>Your current position</small></article>
                    <article><span>JOINING DATE</span><b>{employee.joining_date || "—"}</b><small>Employment start date</small></article>
                    <article><span>EMPLOYMENT STATUS</span><b className="employee-status">{employee.status}</b><small>Current record status</small></article>
                  </div>
                  <section className="employee-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">EMPLOYMENT INFORMATION</span><h2>Your employment details</h2></div><CalendarDays size={20}/></div><div className="employee-details-grid"><div><span>Full name</span><b>{employee.full_name}</b></div><div><span>Email address</span><b>{employee.email || "Not provided"}</b></div><div><span>Contact number</span><b>{employee.phone || "Not provided"}</b></div><div><span>Salary</span><b>{money(employee.compensation_amount,employee.compensation_currency)} / {employee.compensation_frequency}</b></div><div><span>Company</span><b>{employee.company?.name || "—"}</b></div><div><span>Branch</span><b>{employee.branch?.name || "—"}</b></div></div></section>
                </>
              ) : (
                <section className="employee-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">PERSONAL RECORD</span><h2>My profile</h2></div><CircleUserRound size={20}/></div><div className="employee-details-grid"><div><span>Full name</span><b>{employee.full_name}</b></div><div><span>Employee ID</span><b>{employee.employee_code}</b></div><div><span>Email address</span><b>{employee.email || "Not provided"}</b></div><div><span>Contact number</span><b>{employee.phone || "Not provided"}</b></div><div><span>Designation</span><b>{employee.job_title}</b></div><div><span>Joining date</span><b>{employee.joining_date || "—"}</b></div><div><span>Salary</span><b>{money(employee.compensation_amount,employee.compensation_currency)} / {employee.compensation_frequency}</b></div><div><span>Employment status</span><b className="employee-status">{employee.status}</b></div></div><p className="employee-profile-note"><ShieldCheck size={15}/> For corrections to your employee record, contact your HR administrator.</p></section>
              )}
            </>
          )}
          <footer className="employee-footer">© {new Date().getFullYear()} BEAUZEAD LTD · Employee self-service</footer>
        </div>
      </main>
    </div>
  );
}
