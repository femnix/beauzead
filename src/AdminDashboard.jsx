import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Banknote, Bell, BriefcaseBusiness, Building2,
  CalendarDays, CalendarCheck, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardList, Clock3, Download, Filter, GitBranch,
  LayoutDashboard, LockKeyhole, LogOut, Menu, MoreHorizontal, Network,
  Plus, Search, Settings, ShieldCheck, UserCog, UserRound, Users, Wallet, X,
  BarChart3, MapPin, FileText
} from "lucide-react";
import { supabase } from "./supabase";
import "./AdminDashboard.css";

const navGroups = [
  { label: "Workspace", items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }] },
  { label: "People", items: [
    { id: "users", label: "User management", icon: Users },
    { id: "employees", label: "Employees", icon: UserRound },
  ]},
  { label: "Talent acquisition", items: [
    { id: "jobs", label: "Job listings", icon: BriefcaseBusiness },
    { id: "candidates", label: "Candidates", icon: UserCog },
    { id: "interviews", label: "Interviews", icon: CalendarCheck },
  ]},
  { label: "Organisation", items: [
    { id: "companies", label: "Companies", icon: Building2 },
    { id: "departments", label: "Departments", icon: Network },
    { id: "roles", label: "Roles & permissions", icon: ShieldCheck },
    { id: "branches", label: "Branches", icon: GitBranch },
  ]},
  { label: "Operations & finance", items: [
    { id: "attendance", label: "Attendance & leave", icon: Clock3 },
    { id: "payroll", label: "Payroll", icon: Wallet },
  ]},
  { label: "Governance", items: [
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "audit", label: "Audit log", icon: ClipboardList },
    { id: "settings", label: "Settings", icon: Settings },
  ]},
];

const pageConfig = {
  users: { title: "User management", eyebrow: "PEOPLE", description: "Manage portal accounts, access status and company assignments.", action: "Add user", columns: [["name","Name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"],["lastActive","Last active"]] },
  employees: { title: "Employees", eyebrow: "PEOPLE", description: "Maintain employee records, reporting lines and employment details.", action: "Add employee", columns: [["name","Employee"],["employeeId","Employee ID"],["department","Department"],["company","Company"],["branch","Branch"],["status","Status"]] },
  jobs: { title: "Job listings", eyebrow: "TALENT ACQUISITION", description: "Create vacancies and monitor applications across the group.", action: "Create job", columns: [["title","Position"],["department","Department"],["company","Company"],["applicants","Applicants"],["location","Location"],["status","Status"]] },
  candidates: { title: "Candidates", eyebrow: "TALENT ACQUISITION", description: "Track applicants, candidate stages and recruitment progress.", action: "Add candidate", columns: [["name","Candidate"],["position","Applied for"],["source","Source"],["applied","Applied"],["stage","Stage"],["status","Status"]] },
  interviews: { title: "Interviews", eyebrow: "TALENT ACQUISITION", description: "Coordinate interview schedules, panels and candidate outcomes.", action: "Schedule interview", columns: [["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]] },
  companies: { title: "Companies", eyebrow: "ORGANISATION", description: "Manage the legal entities and operating companies in the group.", action: "Add company", columns: [["name","Company"],["type","Entity type"],["industry","Industry"],["location","Head office"],["employees","Employees"],["status","Status"]] },
  departments: { title: "Departments", eyebrow: "ORGANISATION", description: "Organise teams, department heads and company ownership.", action: "Add department", columns: [["name","Department"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]] },
  roles: { title: "Roles & permissions", eyebrow: "GOVERNANCE", description: "Review access roles and their organisation-level scope.", action: "Create role", columns: [["name","Role"],["scope","Scope"],["users","Assigned users"],["permissions","Permissions"],["status","Status"]] },
  branches: { title: "Branches", eyebrow: "ORGANISATION", description: "Maintain office locations, branch managers and operating status.", action: "Add branch", columns: [["name","Branch"],["company","Company"],["city","City"],["country","Country"],["manager","Branch manager"],["status","Status"]] },
  attendance: { title: "Attendance & leave", eyebrow: "OPERATIONS", description: "Review attendance summaries and employee leave requests.", action: "Add entry", columns: [["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]] },
  payroll: { title: "Payroll", eyebrow: "FINANCE", description: "Review payroll periods, employee pay records and payment status.", action: "Prepare payroll", columns: [["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]] },
  reports: { title: "Reports", eyebrow: "INSIGHTS", description: "Explore workforce, recruitment, attendance and payroll reporting.", action: "Export report", columns: [["name","Report"],["category","Category"],["frequency","Frequency"],["updated","Last updated"],["owner","Owner"],["status","Status"]] },
  audit: { title: "Audit log", eyebrow: "GOVERNANCE", description: "Review administrative activity and important account changes.", action: "Export log", columns: [["action","Activity"],["actor","Performed by"],["target","Record"],["date","Date"],["ip","IP address"],["status","Result"]] },
  settings: { title: "Settings", eyebrow: "ADMINISTRATION", description: "Configure organisation-wide preferences and administration defaults.", action: "Save settings", columns: [["setting","Setting"],["description","Description"],["value","Current value"],["updated","Last updated"],["status","Status"]] },
};

const sampleRows = {
  users: [
    { name:"Olivia Bennett", userId:"BW-1001", role:"Company administrator", company:"BEAUZEAD LTD", status:"Active", lastActive:"Today" },
    { name:"Noah Williams", userId:"BW-1002", role:"HR manager", company:"Metric Flux Solutions", status:"Active", lastActive:"Today" },
    { name:"Amelia Carter", userId:"BW-1003", role:"Recruiter", company:"BEAUZEAD LTD", status:"Pending", lastActive:"—" },
  ],
  employees: [
    { name:"Olivia Bennett", employeeId:"EMP-0101", department:"Executive", company:"BEAUZEAD LTD", branch:"United Kingdom", status:"Active" },
    { name:"Noah Williams", employeeId:"EMP-0102", department:"Human Resources", company:"Metric Flux Solutions", branch:"Kannur", status:"Active" },
    { name:"Amelia Carter", employeeId:"EMP-0103", department:"Talent", company:"BEAUZEAD LTD", branch:"United Kingdom", status:"Onboarding" },
  ],
  jobs: [
    { title:"Senior Software Engineer", department:"Engineering", company:"Metric Flux Solutions", applicants:"28", location:"London / Hybrid", status:"Open" },
    { title:"HR Executive", department:"Human Resources", company:"BEAUZEAD LTD", applicants:"16", location:"London", status:"Open" },
    { title:"Marketplace Operations Lead", department:"Operations", company:"BZEAD", applicants:"9", location:"Remote", status:"Review" },
  ],
  candidates: [
    { name:"Harper James", position:"Senior Software Engineer", source:"Careers portal", applied:"22 Dec 2026", stage:"Technical review", status:"In review" },
    { name:"Mason Reed", position:"HR Executive", source:"Referral", applied:"20 Dec 2026", stage:"Interview", status:"Shortlisted" },
    { name:"Ella Thompson", position:"Marketplace Operations Lead", source:"LinkedIn", applied:"19 Dec 2026", stage:"Screening", status:"In review" },
  ],
  interviews: [
    { candidate:"Mason Reed", position:"HR Executive", interviewer:"Noah Williams", date:"28 Dec 2026", time:"10:30 AM", status:"Scheduled" },
    { candidate:"Harper James", position:"Senior Software Engineer", interviewer:"Engineering panel", date:"29 Dec 2026", time:"02:00 PM", status:"Scheduled" },
    { candidate:"Ella Thompson", position:"Marketplace Operations Lead", interviewer:"Olivia Bennett", date:"30 Dec 2026", time:"11:00 AM", status:"Awaiting confirmation" },
  ],
  companies: [
    { name:"BEAUZEAD LTD", type:"Parent company", industry:"Business group", location:"United Kingdom", employees:"12", status:"Active" },
    { name:"Metric Flux Solutions", type:"Group company", industry:"Technology", location:"India", employees:"18", status:"Active" },
    { name:"BZEAD", type:"Group company", industry:"Digital commerce", location:"United Kingdom / India", employees:"8", status:"Active" },
    { name:"Beauzead Logistics", type:"Planned venture", industry:"Global logistics", location:"Not yet established", employees:"0", status:"Planned" },
  ],
  departments: [
    { name:"Executive", company:"BEAUZEAD LTD", head:"Group leadership", members:"3", status:"Active" },
    { name:"Engineering", company:"Metric Flux Solutions", head:"Engineering lead", members:"9", status:"Active" },
    { name:"Marketplace Operations", company:"BZEAD", head:"Operations lead", members:"5", status:"Active" },
  ],
  roles: [
    { name:"Super administrator", scope:"Group-wide", users:"1", permissions:"All permissions", status:"Protected" },
    { name:"Company administrator", scope:"Assigned company", users:"3", permissions:"12 permissions", status:"Active" },
    { name:"HR manager", scope:"Assigned company", users:"2", permissions:"8 permissions", status:"Active" },
    { name:"Employee", scope:"Own profile", users:"32", permissions:"3 permissions", status:"Active" },
  ],
  branches: [
    { name:"United Kingdom Office", company:"BEAUZEAD LTD", city:"Wellingborough", country:"United Kingdom", manager:"Office administrator", status:"Active" },
    { name:"Kannur Office", company:"Metric Flux Solutions", city:"Kannur", country:"India", manager:"Branch administrator", status:"Active" },
    { name:"Remote Operations", company:"BZEAD", city:"Distributed", country:"Multiple", manager:"Operations lead", status:"Active" },
  ],
  attendance: [
    { employee:"Noah Williams", date:"26 Dec 2026", checkIn:"09:02 AM", checkOut:"05:34 PM", leave:"12 days", status:"Present" },
    { employee:"Amelia Carter", date:"26 Dec 2026", checkIn:"—", checkOut:"—", leave:"18 days", status:"Leave" },
    { employee:"Ethan Brooks", date:"26 Dec 2026", checkIn:"09:18 AM", checkOut:"—", leave:"10 days", status:"Present" },
  ],
  payroll: [
    { employee:"Noah Williams", employeeId:"EMP-0102", period:"December 2026", gross:"£3,400.00", net:"£2,710.00", status:"Ready" },
    { employee:"Amelia Carter", employeeId:"EMP-0103", period:"December 2026", gross:"£2,850.00", net:"£2,310.00", status:"Pending review" },
    { employee:"Ethan Brooks", employeeId:"EMP-0104", period:"December 2026", gross:"£3,100.00", net:"£2,490.00", status:"Paid" },
  ],
  reports: [
    { name:"Workforce summary", category:"People", frequency:"Monthly", updated:"24 Dec 2026", owner:"HR", status:"Available" },
    { name:"Recruitment pipeline", category:"Talent", frequency:"Weekly", updated:"26 Dec 2026", owner:"Recruitment", status:"Available" },
    { name:"Payroll reconciliation", category:"Finance", frequency:"Monthly", updated:"—", owner:"Finance", status:"Draft" },
  ],
  audit: [
    { action:"Role permission updated", actor:"Group administrator", target:"HR manager", date:"26 Dec 2026 · 09:14", ip:"192.0.2.14", status:"Success" },
    { action:"New job listing created", actor:"Recruiter", target:"Senior Software Engineer", date:"25 Dec 2026 · 16:42", ip:"192.0.2.21", status:"Success" },
    { action:"Employee profile edited", actor:"HR manager", target:"EMP-0103", date:"24 Dec 2026 · 11:08", ip:"192.0.2.17", status:"Success" },
  ],
  settings: [
    { setting:"Organisation name", description:"Primary group display name", value:"BEAUZEAD LTD", updated:"26 Dec 2026", status:"Active" },
    { setting:"Default timezone", description:"Timezone for dates and schedules", value:"Europe/London", updated:"26 Dec 2026", status:"Active" },
    { setting:"Approval workflow", description:"Payroll and role changes require review", value:"Enabled", updated:"26 Dec 2026", status:"Enabled" },
  ],
};

const modalFields = {
  users:[["name","Full name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"]],
  employees:[["name","Employee name"],["employeeId","Employee ID"],["department","Department"],["company","Company"],["branch","Branch"],["status","Status"]],
  jobs:[["title","Job title"],["department","Department"],["company","Company"],["applicants","Applicants"],["location","Location"],["status","Status"]],
  candidates:[["name","Candidate name"],["position","Position"],["source","Source"],["applied","Applied date"],["stage","Stage"],["status","Status"]],
  interviews:[["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]],
  companies:[["name","Company name"],["type","Entity type"],["industry","Industry"],["location","Head office"],["employees","Employees"],["status","Status"]],
  departments:[["name","Department name"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]],
  roles:[["name","Role name"],["scope","Access scope"],["users","Assigned users"],["permissions","Permission summary"],["status","Status"]],
  branches:[["name","Branch name"],["company","Company"],["city","City"],["country","Country"],["manager","Branch manager"],["status","Status"]],
  attendance:[["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]],
  payroll:[["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]],
};

function getInitials(name = "Admin") {
  return name.split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase();
}

function StatusTag({ value }) {
  const tone = /active|open|paid|success|present|available|ready|scheduled|enabled/i.test(value)
    ? "positive"
    : /pending|review|shortlisted|onboarding|draft|awaiting|leave/i.test(value)
      ? "warning"
      : "neutral";
  return <span className={"ca-status " + tone}><i />{value || "—"}</span>;
}

function AdminDashboard({ profile }) {
  const [active, setActive] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState(sampleRows);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({});
  const [toast, setToast] = useState("");
  const personName = profile?.full_name || "Administrator";
  const roleLabel = (profile?.role_code || "super_admin").replaceAll("_", " ");
  const currentConfig = pageConfig[active];
  const currentNav = navGroups.flatMap(group => group.items).find(item => item.id === active);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  const filteredRows = useMemo(() => {
    const list = rows[active] || [];
    if (!search.trim()) return list;
    const query = search.trim().toLowerCase();
    return list.filter(row => Object.values(row).some(value => String(value).toLowerCase().includes(query)));
  }, [active, rows, search]);

  const choosePage = id => {
    setActive(id);
    setSearch("");
    setSidebarOpen(false);
    setNotificationsOpen(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.assign("/admin/sign-in");
  };

  const openCreate = (id = active) => {
    setActive(id);
    setForm({});
    setModalOpen(true);
    setSidebarOpen(false);
  };

  const submitRecord = event => {
    event.preventDefault();
    const fields = modalFields[active] || [];
    if (!fields.length || !form[fields[0][0]]?.trim()) return;
    setRows(current => ({ ...current, [active]: [...(current[active] || []), form] }));
    setModalOpen(false);
    setToast("Added to this preview only. Database saving is not connected yet.");
    window.setTimeout(() => setToast(""), 3500);
  };

  const exportRows = () => {
    const columns = currentConfig?.columns || [];
    const data = [columns.map(([, label]) => label), ...filteredRows.map(row => columns.map(([key]) => row[key] ?? ""))];
    const csv = data.map(line => line.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type:"text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (active || "admin-data") + "-export.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const navContent = (
    <>
      <div className="ca-brand">
        <img src="/beauzead-wordmark.png" alt="BEAUZEAD" />
        <span>GROUP ADMINISTRATION</span>
      </div>
      <div className="ca-workspace">
        <span className="ca-workspace-mark">B</span>
        <div><b>Group workspace</b><small>BEAUZEAD LTD</small></div>
        <ChevronDown size={15}/>
      </div>
      <nav className="ca-navigation" aria-label="Administration navigation">
        {navGroups.map(group => (
          <div className="ca-nav-group" key={group.label}>
            <p>{group.label}</p>
            {group.items.map(item => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" className={"ca-nav-link " + (active === item.id ? "active" : "")} onClick={() => choosePage(item.id)} aria-current={active === item.id ? "page" : undefined}>
                  <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>
                  {item.id === "interviews" && <em>3</em>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="ca-sidebar-footer">
        <div className="ca-help"><CircleHelp size={17}/><span><b>Need assistance?</b><small>Contact group support</small></span><ArrowUpRight size={14}/></div>
        <div className="ca-user">
          <span className="ca-avatar">{getInitials(personName)}</span>
          <span className="ca-user-copy"><b>{personName}</b><small>{roleLabel}</small></span>
          <button type="button" className="ca-user-logout" onClick={signOut} aria-label="Sign out"><LogOut size={16}/></button>
        </div>
      </div>
    </>
  );

  return (
    <div className="ca-shell">
      {sidebarOpen && <button type="button" className="ca-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={"ca-sidebar " + (sidebarOpen ? "is-open" : "")}>
        <div className="ca-sidebar-scroll">{navContent}</div>
        <button type="button" className="ca-mobile-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={19}/></button>
      </aside>

      <div className="ca-main">
        <header className="ca-topbar">
          <div className="ca-topbar-left">
            <button type="button" className="ca-menu-button" aria-label="Open navigation" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu size={20}/></button>
            <div className="ca-breadcrumb"><span>BEAUZEAD</span><ChevronRight size={14}/><b>{currentNav?.label || "Overview"}</b></div>
          </div>
          <div className="ca-topbar-right">
            <span className="ca-environment"><i/> Administration</span>
            <div className="ca-topbar-separator"/>
            <div className="ca-notification-wrap">
              <button type="button" className={"ca-icon-button " + (notificationsOpen ? "active" : "")} aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}><Bell size={18}/><i/></button>
              {notificationsOpen && <div className="ca-notification-popover"><b>Notifications</b><p>3 interviews need attention.</p><p>1 role is awaiting approval.</p><p>Payroll review is pending.</p></div>}
            </div>
            <div className="ca-topbar-user">
              <span className="ca-avatar">{getInitials(personName)}</span>
              <span><b>{personName}</b><small>{roleLabel}</small></span>
            </div>
            <button type="button" className="ca-top-signout" onClick={signOut}><LogOut size={16}/><span>Sign out</span></button>
          </div>
        </header>

        <main className="ca-content">
          {active === "overview" ? (
            <>
              <section className="ca-welcome">
                <div>
                  <span className="ca-eyebrow">BEAUZEAD LTD <i/> GROUP OVERVIEW</span>
                  <h1>Welcome back, {personName}.</h1>
                  <p>Here’s an overview of activity across your organisation.</p>
                </div>
                <div className="ca-welcome-actions">
                  <button type="button" className="ca-button secondary" onClick={() => choosePage("reports")}><BarChart3 size={16}/> View reports</button>
                  <button type="button" className="ca-button primary" onClick={() => openCreate("jobs")}><Plus size={17}/> Create job</button>
                </div>
              </section>

              <div className="ca-preview-note"><Activity size={16}/><span>Preview workspace — displayed figures are sample data until HR records are connected.</span></div>

              <section className="ca-metrics" aria-label="Organisation summary">
                <article className="ca-metric"><div><span>Total users</span><Users size={19}/></div><strong>42</strong><small className="up">+4 this month</small></article>
                <article className="ca-metric"><div><span>Active employees</span><UserRound size={19}/></div><strong>38</strong><small>Across 3 companies</small></article>
                <article className="ca-metric"><div><span>Open positions</span><BriefcaseBusiness size={19}/></div><strong>03</strong><small>53 applicants</small></article>
                <article className="ca-metric"><div><span>Interviews scheduled</span><CalendarDays size={19}/></div><strong>08</strong><small>Next 7 days</small></article>
              </section>

              <section className="ca-overview-row">
                <article className="ca-card ca-hiring-card">
                  <div className="ca-card-heading"><div><span className="ca-eyebrow">RECRUITMENT</span><h2>Hiring activity</h2></div><button type="button" className="ca-text-link" onClick={() => choosePage("jobs")}>View vacancies <ArrowUpRight size={14}/></button></div>
                  <div className="ca-hiring-summary"><div><strong>53</strong><span>Total applicants</span></div><div><strong>08</strong><span>Interviews</span></div><div><strong>03</strong><span>Open positions</span></div></div>
                  <div className="ca-chart" role="img" aria-label="Illustrative applications received from July to December">
                    {[["Jul",38],["Aug",56],["Sep",47],["Oct",72],["Nov",62],["Dec",88]].map(([month,value]) => <div className="ca-chart-column" key={month}><div className="ca-bar-track"><span style={{height:value+"%"}}/></div><small>{month}</small></div>)}
                  </div>
                  <div className="ca-chart-foot"><span><i/> Applications received</span><small>Last six months · illustrative</small></div>
                </article>

                <article className="ca-card ca-pipeline-card">
                  <div className="ca-card-heading"><div><span className="ca-eyebrow">TALENT PIPELINE</span><h2>Candidate stages</h2></div><button type="button" className="ca-square-action" aria-label="View candidates" onClick={() => choosePage("candidates")}><ArrowUpRight size={16}/></button></div>
                  {[["New applications",24],["Screening",14],["Interview",9],["Offer stage",3]].map(([label,value]) => <div className="ca-pipeline-item" key={label}><div><span>{label}</span><b>{value}</b></div><div className="ca-progress"><i style={{width:(value/24*100)+"%"}}/></div></div>)}
                </article>
              </section>

              <section className="ca-overview-row ca-overview-row-bottom">
                <article className="ca-card">
                  <div className="ca-card-heading"><div><span className="ca-eyebrow">UPCOMING</span><h2>Next interviews</h2></div><button type="button" className="ca-text-link" onClick={() => choosePage("interviews")}>View calendar <ArrowUpRight size={14}/></button></div>
                  <div className="ca-interview-list">
                    {sampleRows.interviews.map((item,index) => <div className="ca-interview" key={item.candidate}><span className="ca-date-tile"><b>{28+index}</b><small>DEC</small></span><span className="ca-interview-info"><b>{item.candidate}</b><small>{item.position}</small></span><span className="ca-interview-time"><b>{item.time}</b><small>{item.status}</small></span></div>)}
                  </div>
                </article>
                <article className="ca-card ca-payroll-card">
                  <div className="ca-card-heading"><div><span className="ca-eyebrow">FINANCE</span><h2>Payroll summary</h2></div><button type="button" className="ca-square-action" aria-label="Open payroll" onClick={() => choosePage("payroll")}><ArrowUpRight size={16}/></button></div>
                  <p>December 2026 · sample figures</p>
                  <strong className="ca-payroll-total">£8,510.00</strong>
                  <div className="ca-payroll-status"><span><i className="paid"/>1 paid</span><span><i className="ready"/>1 ready</span><span><i className="review"/>1 review</span></div>
                  <div className="ca-payroll-bar"><i/></div>
                  <button type="button" className="ca-text-link" onClick={() => choosePage("payroll")}>Open payroll register <ArrowUpRight size={14}/></button>
                </article>
              </section>

              <section className="ca-card ca-quick-card">
                <div className="ca-card-heading"><div><span className="ca-eyebrow">SHORTCUTS</span><h2>Quick actions</h2></div></div>
                <div className="ca-quick-grid">
                  <button type="button" onClick={() => openCreate("employees")}><UserRound size={20}/><span><b>Add employee</b><small>Create an employee record</small></span><ArrowUpRight size={15}/></button>
                  <button type="button" onClick={() => openCreate("jobs")}><BriefcaseBusiness size={20}/><span><b>Post a job</b><small>Publish a vacancy</small></span><ArrowUpRight size={15}/></button>
                  <button type="button" onClick={() => openCreate("interviews")}><CalendarCheck size={20}/><span><b>Schedule interview</b><small>Arrange a candidate meeting</small></span><ArrowUpRight size={15}/></button>
                  <button type="button" onClick={() => choosePage("companies")}><Building2 size={20}/><span><b>Manage companies</b><small>View group entities</small></span><ArrowUpRight size={15}/></button>
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="ca-page-heading">
                <div><span className="ca-eyebrow">{currentConfig.eyebrow} <i/> MANAGEMENT</span><h1>{currentConfig.title}</h1><p>{currentConfig.description}</p></div>
                <div className="ca-page-actions"><button type="button" className="ca-button secondary" onClick={exportRows}><Download size={16}/> Export</button>{modalFields[active] && <button type="button" className="ca-button primary" onClick={() => openCreate()}><Plus size={17}/>{currentConfig.action}</button>}</div>
              </section>
              {active === "roles" && <div className="ca-inline-note"><LockKeyhole size={16}/> Administrative permissions must be reviewed before being applied.</div>}
              {active === "payroll" && <div className="ca-inline-note"><ShieldCheck size={16}/> Payroll figures are illustrative. Payment processing is not connected.</div>}
              {active === "audit" && <div className="ca-inline-note"><Activity size={16}/> These are preview entries. Production audit records will be written server-side.</div>}

              {active === "settings" ? (
                <section className="ca-settings-grid">
                  <article className="ca-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">GENERAL</span><h2>Organisation preferences</h2></div><Building2 size={20}/></div><label>Organisation name<input defaultValue="BEAUZEAD LTD"/></label><label>Default timezone<select defaultValue="Europe/London"><option>Europe/London</option><option>Asia/Kolkata</option><option>UTC</option></select></label><label>Default currency<select defaultValue="GBP"><option>GBP (£)</option><option>INR (₹)</option><option>USD ($)</option></select></label><button type="button" className="ca-button primary" onClick={() => setToast("Settings are preview-only and have not been saved.")}>Save preferences</button></article>
                  <article className="ca-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">SECURITY</span><h2>Access policies</h2></div><ShieldCheck size={20}/></div><div className="ca-setting-line"><span><b>Multi-factor authentication</b><small>Recommended for privileged accounts.</small></span><em>Planned</em></div><div className="ca-setting-line"><span><b>Payroll approval</b><small>Require approval before payroll is finalised.</small></span><em>Planned</em></div><div className="ca-setting-line"><span><b>Session timeout</b><small>Automatic inactive-session expiry.</small></span><b>30 minutes</b></div></article>
                </section>
              ) : active === "reports" ? (
                <section className="ca-report-grid">{[["Workforce overview","Headcount and company distribution",Users],["Recruitment performance","Vacancies, applications and hiring stages",BriefcaseBusiness],["Attendance report","Presence, leave and absence trends",CalendarDays],["Payroll register","Monthly payroll and approvals",Banknote]].map(([name,description,Icon]) => <button type="button" className="ca-report-card" key={name} onClick={() => setToast(name+" report is a preview only.")}><Icon size={22}/><b>{name}</b><span>{description}</span><small>Open report <ArrowUpRight size={14}/></small></button>)}</section>
              ) : (
                <section className="ca-table-card">
                  <div className="ca-table-toolbar"><div><b>{filteredRows.length}</b><span> records in preview</span></div><div className="ca-table-tools"><label className="ca-search"><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={"Search "+currentConfig.title.toLowerCase()}/></label><button type="button" className="ca-filter-button" onClick={() => setSearch("")}><Filter size={15}/> Clear</button></div></div>
                  <div className="ca-table-wrap"><table><thead><tr>{currentConfig.columns.map(([,label]) => <th key={label}>{label}</th>)}</tr></thead><tbody>
                    {filteredRows.map((row,index) => <tr key={index}>{currentConfig.columns.map(([key]) => <td key={key}>{key==="status" || key==="stage" ? <StatusTag value={row[key]}/> : ["name","title","candidate","employee","action"].includes(key) ? <b className="ca-cell-title">{row[key] || "—"}</b> : row[key] || "—"}</td>)}</tr>)}
                    {!filteredRows.length && <tr><td className="ca-empty" colSpan={currentConfig.columns.length}>No matching records found.</td></tr>}
                  </tbody></table></div>
                  <div className="ca-table-footer"><span>Showing {filteredRows.length} of {(rows[active] || []).length} records</span><span>Preview dataset</span></div>
                </section>
              )}
            </>
          )}

          <footer className="ca-footer"><span>© {new Date().getFullYear()} BEAUZEAD LTD · Administration</span><span><i/> Preview data · Not connected to production HR records</span></footer>
        </main>
      </div>

      {modalOpen && (
        <div className="ca-modal-backdrop" onMouseDown={() => setModalOpen(false)}>
          <section className="ca-modal" role="dialog" aria-modal="true" aria-labelledby="ca-modal-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading"><div><span className="ca-eyebrow">NEW RECORD</span><h2 id="ca-modal-title">{pageConfig[active]?.action || "Create record"}</h2><p>This form currently adds a temporary preview row only.</p></div><button type="button" onClick={() => setModalOpen(false)} aria-label="Close dialog"><X size={19}/></button></div>
            <form onSubmit={submitRecord}><div className="ca-modal-fields">{(modalFields[active] || []).map(([key,label]) => <label key={key}>{label}<input required={key===modalFields[active]?.[0]?.[0]} value={form[key] || ""} onChange={event => setForm(current => ({...current,[key]:event.target.value}))} placeholder={"Enter "+label.toLowerCase()}/></label>)}</div><div className="ca-modal-actions"><button type="button" className="ca-button secondary" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="ca-button primary"><Plus size={16}/>Add preview record</button></div></form>
          </section>
        </div>
      )}
      {toast && <div className="ca-toast"><Check size={16}/>{toast}</div>}
    </div>
  );
}

export default AdminDashboard;
