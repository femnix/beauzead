import { useMemo, useState } from "react";
import { supabase } from "./supabase";
import {
  Activity, ArrowUpRight, Banknote, Bell, BriefcaseBusiness, Building2,
  CalendarDays, CalendarCheck, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardList, Clock3, Download, Filter, GitBranch,
  LayoutDashboard, LockKeyhole, Menu, MoreHorizontal, Plus, Search, Settings,
  ShieldCheck, UserCog, UserRound, Users, Wallet, X, BarChart3, Network, LogOut
} from "lucide-react";
import "./AdminDashboard.css";

const navigation = [
  { label: "Overview", items: [{ id: "overview", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "People", items: [
    { id: "users", label: "User management", icon: Users },
    { id: "employees", label: "Employees", icon: UserRound }
  ]},
  { label: "Talent acquisition", items: [
    { id: "jobs", label: "Job listings", icon: BriefcaseBusiness },
    { id: "candidates", label: "Candidates", icon: UserCog },
    { id: "interviews", label: "Interviews", icon: CalendarCheck }
  ]},
  { label: "Organisation", items: [
    { id: "companies", label: "Companies", icon: Building2 },
    { id: "departments", label: "Departments", icon: Network },
    { id: "roles", label: "Roles & permissions", icon: ShieldCheck },
    { id: "branches", label: "Branches", icon: GitBranch }
  ]},
  { label: "Operations", items: [
    { id: "attendance", label: "Attendance & leave", icon: Clock3 },
    { id: "payroll", label: "Payroll", icon: Wallet }
  ]},
  { label: "Insights & control", items: [
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "audit", label: "Audit log", icon: ClipboardList },
    { id: "settings", label: "Settings", icon: Settings }
  ]}
];

const pageConfig = {
  users: { title: "User management", eyebrow: "PEOPLE", description: "Manage portal accounts, access status and company assignments.", action: "Add user", columns: [["name","Name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"],["lastActive","Last active"]] },
  employees: { title: "Employees", eyebrow: "PEOPLE", description: "Maintain employee records, reporting lines and employment details.", action: "Add employee", columns: [["name","Employee"],["employeeId","Employee ID"],["department","Department"],["company","Company"],["branch","Branch"],["status","Status"]] },
  jobs: { title: "Job listings", eyebrow: "TALENT ACQUISITION", description: "Create vacancies and monitor applications across the group.", action: "Create job", columns: [["title","Position"],["department","Department"],["company","Company"],["applicants","Applicants"],["location","Location"],["status","Status"]] },
  candidates: { title: "Candidates", eyebrow: "TALENT ACQUISITION", description: "Track applicants, candidate stages and recruitment progress.", action: "Add candidate", columns: [["name","Candidate"],["position","Applied for"],["source","Source"],["applied","Applied"],["stage","Stage"],["status","Status"]] },
  interviews: { title: "Interviews", eyebrow: "TALENT ACQUISITION", description: "Coordinate interview schedules, panels and candidate outcomes.", action: "Schedule interview", columns: [["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]] },
  companies: { title: "Companies", eyebrow: "ORGANISATION", description: "Manage the legal entities and operating companies in the group.", action: "Add company", columns: [["name","Company"],["type","Entity type"],["industry","Industry"],["location","Head office"],["employees","Employees"],["status","Status"]] },
  departments: { title: "Departments", eyebrow: "ORGANISATION", description: "Organise teams, department heads and company ownership.", action: "Add department", columns: [["name","Department"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]] },
  roles: { title: "Roles & permissions", eyebrow: "ACCESS CONTROL", description: "Define access roles and the permissions assigned to each role.", action: "Create role", columns: [["name","Role"],["scope","Scope"],["users","Assigned users"],["permissions","Permissions"],["status","Status"]] },
  branches: { title: "Branches", eyebrow: "ORGANISATION", description: "Maintain office locations, branch managers and operating status.", action: "Add branch", columns: [["name","Branch"],["company","Company"],["city","City"],["country","Country"],["manager","Branch manager"],["status","Status"]] },
  attendance: { title: "Attendance & leave", eyebrow: "OPERATIONS", description: "Review attendance summaries and employee leave requests.", action: "Add entry", columns: [["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]] },
  payroll: { title: "Payroll", eyebrow: "FINANCE", description: "Review payroll periods, employee pay records and payment status.", action: "Prepare payroll", columns: [["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]] },
  reports: { title: "Reports", eyebrow: "INSIGHTS", description: "Explore workforce, recruitment, attendance and payroll reporting.", action: "Export report", columns: [["name","Report"],["category","Category"],["frequency","Frequency"],["updated","Last updated"],["owner","Owner"],["status","Status"]] },
  audit: { title: "Audit log", eyebrow: "SECURITY & CONTROL", description: "Review administrative activity and important account changes.", action: "Export log", columns: [["action","Activity"],["actor","Performed by"],["target","Record"],["date","Date"],["ip","IP address"],["status","Result"]] },
  settings: { title: "System settings", eyebrow: "ADMINISTRATION", description: "Configure organisation-wide preferences and administration defaults.", action: "Save settings", columns: [["setting","Setting"],["description","Description"],["value","Current value"],["updated","Last updated"],["status","Status"]] }
};

const initialRows = {
  users: [
    { name: "Olivia Bennett", userId: "BW-1001", role: "Group administrator", company: "BEAUZEAD LTD", status: "Active", lastActive: "Today" },
    { name: "Noah Williams", userId: "BW-1002", role: "HR manager", company: "Metric Flux Solutions", status: "Active", lastActive: "Today" },
    { name: "Amelia Carter", userId: "BW-1003", role: "Recruiter", company: "BEAUZEAD LTD", status: "Pending", lastActive: "—" },
    { name: "Ethan Brooks", userId: "BW-1004", role: "Finance officer", company: "BZEAD", status: "Active", lastActive: "Yesterday" }
  ],
  employees: [
    { name: "Olivia Bennett", employeeId: "EMP-0101", department: "Executive", company: "BEAUZEAD LTD", branch: "London", status: "Active" },
    { name: "Noah Williams", employeeId: "EMP-0102", department: "Human Resources", company: "Metric Flux Solutions", branch: "Kannur", status: "Active" },
    { name: "Amelia Carter", employeeId: "EMP-0103", department: "Talent", company: "BEAUZEAD LTD", branch: "London", status: "Onboarding" },
    { name: "Ethan Brooks", employeeId: "EMP-0104", department: "Finance", company: "BZEAD", branch: "Remote", status: "Active" }
  ],
  jobs: [
    { title: "Senior Software Engineer", department: "Engineering", company: "Metric Flux Solutions", applicants: "28", location: "London / Hybrid", status: "Open" },
    { title: "HR Executive", department: "Human Resources", company: "BEAUZEAD LTD", applicants: "16", location: "London", status: "Open" },
    { title: "Marketplace Operations Lead", department: "Operations", company: "BZEAD", applicants: "9", location: "Remote", status: "Review" }
  ],
  candidates: [
    { name: "Harper James", position: "Senior Software Engineer", source: "Careers portal", applied: "22 Dec 2026", stage: "Technical review", status: "In review" },
    { name: "Mason Reed", position: "HR Executive", source: "Referral", applied: "20 Dec 2026", stage: "Interview", status: "Shortlisted" },
    { name: "Ella Thompson", position: "Marketplace Operations Lead", source: "LinkedIn", applied: "19 Dec 2026", stage: "Screening", status: "In review" }
  ],
  interviews: [
    { candidate: "Mason Reed", position: "HR Executive", interviewer: "Noah Williams", date: "28 Dec 2026", time: "10:30 AM", status: "Scheduled" },
    { candidate: "Harper James", position: "Senior Software Engineer", interviewer: "Engineering panel", date: "29 Dec 2026", time: "02:00 PM", status: "Scheduled" },
    { candidate: "Ella Thompson", position: "Marketplace Operations Lead", interviewer: "Olivia Bennett", date: "30 Dec 2026", time: "11:00 AM", status: "Awaiting confirmation" }
  ],
  companies: [
    { name: "BEAUZEAD LTD", type: "Parent company", industry: "Business group", location: "United Kingdom", employees: "12", status: "Active" },
    { name: "Metric Flux Solutions", type: "Group company", industry: "Technology", location: "India", employees: "18", status: "Active" },
    { name: "BZEAD", type: "Group company", industry: "Digital commerce", location: "United Kingdom / India", employees: "8", status: "Active" },
  { name: "Beauzead Logistics", type: "Planned venture", industry: "Global logistics", location: "Not yet established", employees: "0", status: "Planned" }
  ],
  departments: [
    { name: "Executive", company: "BEAUZEAD LTD", head: "Olivia Bennett", members: "3", status: "Active" },
    { name: "Engineering", company: "Metric Flux Solutions", head: "Department lead", members: "9", status: "Active" },
    { name: "Marketplace Operations", company: "BZEAD", head: "Operations lead", members: "5", status: "Active" }
  ],
  roles: [
    { name: "Super administrator", scope: "Group-wide", users: "1", permissions: "All permissions", status: "Protected" },
    { name: "Company administrator", scope: "Assigned company", users: "3", permissions: "12 permissions", status: "Active" },
    { name: "HR manager", scope: "Assigned company", users: "2", permissions: "8 permissions", status: "Active" },
    { name: "Employee", scope: "Own profile", users: "32", permissions: "3 permissions", status: "Active" }
  ],
  branches: [
    { name: "United Kingdom Office", company: "BEAUZEAD LTD", city: "Wellingborough", country: "United Kingdom", manager: "Office administrator", status: "Active" },
    { name: "Kannur Office", company: "Metric Flux Solutions", city: "Kannur", country: "India", manager: "Branch administrator", status: "Active" },
    { name: "Remote Operations", company: "BZEAD", city: "Distributed", country: "Multiple", manager: "Operations lead", status: "Active" }
  ],
  attendance: [
    { employee: "Noah Williams", date: "26 Dec 2026", checkIn: "09:02 AM", checkOut: "05:34 PM", leave: "12 days", status: "Present" },
    { employee: "Amelia Carter", date: "26 Dec 2026", checkIn: "—", checkOut: "—", leave: "18 days", status: "Leave" },
    { employee: "Ethan Brooks", date: "26 Dec 2026", checkIn: "09:18 AM", checkOut: "—", leave: "10 days", status: "Present" }
  ],
  payroll: [
    { employee: "Noah Williams", employeeId: "EMP-0102", period: "December 2026", gross: "£3,400.00", net: "£2,710.00", status: "Ready" },
    { employee: "Amelia Carter", employeeId: "EMP-0103", period: "December 2026", gross: "£2,850.00", net: "£2,310.00", status: "Pending review" },
    { employee: "Ethan Brooks", employeeId: "EMP-0104", period: "December 2026", gross: "£3,100.00", net: "£2,490.00", status: "Paid" }
  ],
  reports: [
    { name: "Workforce summary", category: "People", frequency: "Monthly", updated: "24 Dec 2026", owner: "HR", status: "Available" },
    { name: "Recruitment pipeline", category: "Talent", frequency: "Weekly", updated: "26 Dec 2026", owner: "Recruitment", status: "Available" },
    { name: "Payroll reconciliation", category: "Finance", frequency: "Monthly", updated: "—", owner: "Finance", status: "Draft" }
  ],
  audit: [
    { action: "Role permission updated", actor: "Group administrator", target: "HR manager", date: "26 Dec 2026 · 09:14", ip: "192.0.2.14", status: "Success" },
    { action: "New job listing created", actor: "Recruiter", target: "Senior Software Engineer", date: "25 Dec 2026 · 16:42", ip: "192.0.2.21", status: "Success" },
    { action: "Employee profile edited", actor: "HR manager", target: "EMP-0103", date: "24 Dec 2026 · 11:08", ip: "192.0.2.17", status: "Success" }
  ],
  settings: [
    { setting: "Organisation name", description: "Primary group display name", value: "BEAUZEAD LTD", updated: "26 Dec 2026", status: "Active" },
    { setting: "Default timezone", description: "Timezone for dates and schedules", value: "Europe/London", updated: "26 Dec 2026", status: "Active" },
    { setting: "Approval workflow", description: "Payroll and role changes require review", value: "Enabled", updated: "26 Dec 2026", status: "Enabled" }
  ]
};

const metricCards = [
  { label: "Total users", value: "42", change: "+4 this month", icon: Users },
  { label: "Active employees", value: "38", change: "Across 3 companies", icon: UserRound },
  { label: "Open positions", value: "03", change: "53 applicants", icon: BriefcaseBusiness },
  { label: "Interviews scheduled", value: "08", change: "Next 7 days", icon: CalendarDays }
];

const modalFields = {
  users: [["name","Full name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"]],
  employees: [["name","Employee name"],["employeeId","Employee ID"],["department","Department"],["company","Company"],["branch","Branch"],["status","Status"]],
  jobs: [["title","Job title"],["department","Department"],["company","Company"],["applicants","Applicants"],["location","Location"],["status","Status"]],
  candidates: [["name","Candidate name"],["position","Position"],["source","Source"],["applied","Applied date"],["stage","Stage"],["status","Status"]],
  interviews: [["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]],
  companies: [["name","Company name"],["type","Entity type"],["industry","Industry"],["location","Head office"],["employees","Employees"],["status","Status"]],
  departments: [["name","Department name"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]],
  roles: [["name","Role name"],["scope","Access scope"],["users","Assigned users"],["permissions","Permission summary"],["status","Status"]],
  branches: [["name","Branch name"],["company","Company"],["city","City"],["country","Country"],["manager","Branch manager"],["status","Status"]],
  attendance: [["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]],
  payroll: [["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]]
};

function StatusPill({ value }) {
  const tone = /active|open|paid|success|present|available|ready|scheduled|enabled/i.test(value)
    ? "positive"
    : /pending|review|shortlisted|onboarding|draft|awaiting|leave/i.test(value)
      ? "warning"
      : /protected/i.test(value) ? "neutral" : "neutral";
  return <span className={"ad-status " + tone}><i />{value || "—"}</span>;
}

function AdminDashboard({ profile }) {
  const [active, setActive] = useState("overview");
  const [query, setQuery] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({});
  const [toast, setToast] = useState("");
  const [rows, setRows] = useState(initialRows);
  const roleLabel = (profile?.role_code || "super_admin").replaceAll("_", " ");
  const signOut = async () => { await supabase.auth.signOut(); window.location.assign("/admin/sign-in"); };

  const config = pageConfig[active];
  const activeNav = navigation.flatMap(group => group.items).find(item => item.id === active);
  const visibleRows = useMemo(() => {
    const items = rows[active] || [];
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(item => Object.values(item).some(value => String(value).toLowerCase().includes(q)));
  }, [active, query, rows]);

  const choosePage = (id) => {
    setActive(id);
    setQuery("");
    setMobileNav(false);
    setNotificationOpen(false);
  };

  const openModal = (id = active) => {
    setActive(id);
    setForm({});
    setModalOpen(true);
  };

  const submitRecord = (event) => {
    event.preventDefault();
    if (!form[Object.keys(form)[0]] && !Object.values(form).some(Boolean)) return;
    setRows(current => ({ ...current, [active]: [...(current[active] || []), form] }));
    setModalOpen(false);
    setToast("Record added to this preview.");
    window.setTimeout(() => setToast(""), 2600);
  };

  const exportRows = () => {
    const columns = config?.columns || [];
    const data = [columns.map(([, label]) => label), ...visibleRows.map(row => columns.map(([key]) => row[key] ?? ""))];
    const csv = data.map(line => line.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = (active || "admin-data") + "-export.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const createAction = config?.action || "Create";
  const title = active === "overview" ? "Dashboard overview" : config.title;

  return (
    <div className="ad-shell" style={{ display: "flex", flexDirection: "row", alignItems: "stretch", width: "100%", minHeight: "100vh", margin: 0, padding: 0 }}>
      <aside className={"ad-sidebar " + (mobileNav ? "open" : "")} style={{ position: "sticky", top: 0, alignSelf: "flex-start", flex: "0 0 260px", width: 260, height: "100vh", background: "#10100e", display: "flex", flexDirection: "column", zIndex: 20, transform: "none" }}>
        <div className="ad-brand">
          <img className="ad-brand-wordmark" src="/beauzead-wordmark.png" alt="BEAUZEAD" /><span className="ad-brand-context">ADMIN</span>
          <button className="ad-mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18}/></button>
        </div>
        <div className="ad-workspace"><span className="ad-workspace-dot" /><div><b>Group workspace</b><small>BEAUZEAD LTD</small></div><ChevronDown size={14}/></div>
        <nav className="ad-navigation">
          {navigation.map(group => (
            <div className="ad-nav-group" key={group.label}>
              <span className="ad-nav-label">{group.label}</span>
              {group.items.map(item => {
                const Icon = item.icon;
                return <button key={item.id} className={"ad-nav-item " + (active === item.id ? "selected" : "")} onClick={() => choosePage(item.id)}>
                  <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>{item.id === "interviews" && <small>3</small>}
                </button>;
              })}
            </div>
          ))}
        </nav>
        <div className="ad-sidebar-bottom">
          <div className="ad-help"><CircleHelp size={17}/><div><b>Need assistance?</b><span>Visit help centre</span></div><ArrowUpRight size={14}/></div>
          <div className="ad-profile"><div className="ad-avatar">AD</div><div><b>{profile?.full_name || "Administrator"}</b><small>{roleLabel}</small></div><button className="ad-profile-logout" onClick={signOut} aria-label="Sign out"><LogOut size={15}/></button></div>
        </div>
      </aside>

      <div className="ad-main" style={{ flex: "1 1 auto", width: "auto", minWidth: 0, margin: 0 }}>
        <header className="ad-topbar">
          <div className="ad-topbar-left">
            <button className="ad-menu-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20}/></button>
            <div className="ad-breadcrumb"><span>BEAUZEAD</span><ChevronRight size={13}/><b>{activeNav?.label || "Overview"}</b></div>
          </div>
          <div className="ad-topbar-actions">
            <span className="ad-preview-label"><i /> Preview environment</span>
            <button className={"ad-icon-button " + (notificationOpen ? "active" : "")} onClick={() => setNotificationOpen(!notificationOpen)} aria-label="Notifications"><Bell size={18}/><i /></button>
            <div className="ad-topbar-divider" />
            <div className="ad-top-user"><div className="ad-avatar small">AD</div><div><b>{profile?.full_name || "Administrator"}</b><small>{roleLabel}</small></div></div>
            <button className="ad-signout" onClick={signOut} title="Sign out"><LogOut size={15}/> Sign out</button>
            {notificationOpen && <div className="ad-notification-popover"><b>Notifications</b><p><span />3 interviews need attention.</p><p><span />1 role is awaiting approval.</p><p><span />Payroll review is pending.</p></div>}
          </div>
        </header>

        <main className="ad-content">
          {active === "overview" ? (
            <>
              <div className="ad-page-heading">
                <div><span className="ad-eyebrow">SATURDAY, 26 DECEMBER 2026 · GROUP OVERVIEW</span><h1>Welcome, {profile?.full_name || "Administrator"}</h1><p>Here’s what’s happening across your organisation today.</p></div>
                <div className="ad-heading-actions"><button className="ad-button secondary" onClick={() => choosePage("reports")}><BarChart3 size={16}/> View reports</button><button className="ad-button primary" onClick={() => openModal("jobs")}><Plus size={17}/> Create job</button></div>
              </div>
              <div className="ad-demo-note"><Activity size={15}/><span>Sample dashboard data is shown for layout preview. Connect the HR database to display live company records.</span></div>
              <section className="ad-metrics">
                {metricCards.map(card => { const Icon = card.icon; return <article className="ad-metric-card" key={card.label}><div className="ad-metric-top"><span>{card.label}</span><Icon size={18}/></div><strong>{card.value}</strong><small>{card.change}</small></article>; })}
              </section>
              <section className="ad-overview-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.3fr) minmax(280px, 1fr)", gap: 16, marginBottom: 16, width: "100%" }}>
                <article className="ad-panel ad-hiring-panel" style={{ display: "block", minHeight: 250, visibility: "visible" }}>
                  <div className="ad-panel-heading"><div><span className="ad-eyebrow">RECRUITMENT</span><h2>Hiring activity</h2></div><button className="ad-link-button" onClick={() => choosePage("jobs")}>View vacancies <ArrowUpRight size={14}/></button></div>
                  <div className="ad-hiring-summary"><div><strong>53</strong><span>Total applicants</span></div><div><strong>08</strong><span>Interviews</span></div><div><strong>03</strong><span>Open roles</span></div></div>
                  <div className="ad-chart">
                    {["Jul","Aug","Sep","Oct","Nov","Dec"].map((month,index) => <div className="ad-chart-col" key={month}><div className="ad-chart-bar-wrap"><span style={{height:[38,56,47,72,62,88][index] + "%"}} /></div><small>{month}</small></div>)}
                  </div>
                  <div className="ad-chart-caption"><span><i className="gold-dot"/>Applications received</span><small>Last 6 months · illustrative</small></div>
                </article>
                <article className="ad-panel ad-pipeline-panel" style={{ display: "block", minHeight: 250, visibility: "visible" }}>
                  <div className="ad-panel-heading"><div><span className="ad-eyebrow">TALENT PIPELINE</span><h2>Candidate stages</h2></div><button className="ad-more-button" onClick={() => choosePage("candidates")} aria-label="View candidates"><ArrowUpRight size={16}/></button></div>
                  {[["New applications",24,"#c6a15b"],["Screening",14,"#a8a39a"],["Interview",9,"#8f9b8d"],["Offer stage",3,"#7e8b7a"]].map(([label,value,color]) => <div className="ad-pipeline-row" key={label}><div><span>{label}</span><b>{value}</b></div><div className="ad-progress"><i style={{width:(value/24*100)+"%",background:color}}/></div></div>)}
                </article>
              </section>
              <section className="ad-overview-grid lower" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(280px, 1fr)", gap: 16, marginBottom: 16, width: "100%" }}>
                <article className="ad-panel">
                  <div className="ad-panel-heading"><div><span className="ad-eyebrow">UPCOMING</span><h2>Next interviews</h2></div><button className="ad-link-button" onClick={() => choosePage("interviews")}>View calendar <ArrowUpRight size={14}/></button></div>
                  <div className="ad-mini-list">
                    {rows.interviews.slice(0,3).map((item,index) => <div className="ad-mini-item" key={item.candidate}><div className="ad-date-block"><b>{28+index}</b><small>DEC</small></div><div className="ad-mini-info"><b>{item.candidate}</b><span>{item.position}</span></div><div className="ad-mini-time"><b>{item.time}</b><small>{item.status}</small></div></div>)}
                  </div>
                </article>
                <article className="ad-panel">
                  <div className="ad-panel-heading"><div><span className="ad-eyebrow">FINANCE</span><h2>Payroll summary</h2></div><button className="ad-link-button" onClick={() => choosePage("payroll")}>Open payroll <ArrowUpRight size={14}/></button></div>
                  <div className="ad-payroll-total"><span>December payroll · sample figures</span><strong>£8,510.00</strong></div>
                  <div className="ad-payroll-stats"><div><i className="green-dot"/> <b>1 paid</b></div><div><i className="gold-dot"/> <b>1 ready</b></div><div><i className="grey-dot"/> <b>1 review</b></div></div>
                  <div className="ad-payroll-progress"><span style={{width:"33%"}}/></div>
                </article>
              </section>
              <section className="ad-panel ad-quick-panel" style={{ display: "block", visibility: "visible", marginBottom: 16 }}>
                <div className="ad-panel-heading"><div><span className="ad-eyebrow">SHORTCUTS</span><h2>Quick actions</h2></div></div>
                <div className="ad-quick-actions">
                  <button onClick={() => openModal("employees")}><UserRound/><span><b>Add employee</b><small>Create an employee record</small></span><ArrowUpRight/></button>
                  <button onClick={() => openModal("jobs")}><BriefcaseBusiness/><span><b>Post a job</b><small>Publish a vacancy</small></span><ArrowUpRight/></button>
                  <button onClick={() => openModal("interviews")}><CalendarCheck/><span><b>Schedule interview</b><small>Arrange a candidate meeting</small></span><ArrowUpRight/></button>
                  <button onClick={() => choosePage("companies")}><Building2/><span><b>Manage companies</b><small>View group entities</small></span><ArrowUpRight/></button>
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="ad-page-heading">
                <div><span className="ad-eyebrow">{config.eyebrow} / MANAGEMENT</span><h1>{title}</h1><p>{config.description}</p></div>
                <div className="ad-heading-actions">
                  <button className="ad-button secondary" onClick={exportRows}><Download size={16}/> Export</button>
                  {modalFields[active] && <button className="ad-button primary" onClick={() => openModal()}><Plus size={17}/>{createAction}</button>}
                </div>
              </div>
              {active === "roles" && <div className="ad-warning-note"><LockKeyhole size={15}/>Changes to administrative permissions should be reviewed before applying them in production.</div>}
              {active === "payroll" && <div className="ad-warning-note"><ShieldCheck size={15}/>Payroll figures are illustrative only. No payment or bank instruction is connected.</div>}
              {active === "audit" && <div className="ad-demo-note"><Activity size={15}/><span>Sample audit entries only. Production audit records must be written server-side and protected from editing.</span></div>}
              {active === "settings" ? (
                <div className="ad-settings-grid">
                  <article className="ad-panel"><div className="ad-panel-heading"><div><span className="ad-eyebrow">GENERAL</span><h2>Organisation settings</h2></div><Building2/></div><label>Organisation display name<input defaultValue="BEAUZEAD LTD"/></label><label>Default timezone<select defaultValue="Europe/London"><option>Europe/London</option><option>Asia/Kolkata</option><option>UTC</option></select></label><label>Default currency<select defaultValue="GBP"><option>GBP (£)</option><option>INR (₹)</option><option>USD ($)</option></select></label><button className="ad-button primary" onClick={() => setToast("Settings are shown in preview only.")}>Save preferences</button></article>
                  <article className="ad-panel"><div className="ad-panel-heading"><div><span className="ad-eyebrow">SECURITY</span><h2>Access policies</h2></div><ShieldCheck/></div><div className="ad-setting-row"><div><b>Multi-factor authentication</b><small>Require a second factor for privileged accounts.</small></div><span className="ad-toggle on">On</span></div><div className="ad-setting-row"><div><b>Admin approval for payroll</b><small>Require approval before payroll is finalised.</small></div><span className="ad-toggle on">On</span></div><div className="ad-setting-row"><div><b>Session timeout</b><small>Automatically end inactive sessions.</small></div><b>30 minutes</b></div></article>
                </div>
              ) : active === "reports" ? (
                <div className="ad-report-grid">
                  {[["Workforce overview","Headcount, employee status and company distribution",Users],["Recruitment performance","Vacancies, applications and hiring stages",BriefcaseBusiness],["Attendance report","Presence, leave balance and absence trends",CalendarDays],["Payroll register","Monthly payroll and approval summary",Banknote]].map(([name,desc,Icon]) => <button className="ad-report-card" key={name} onClick={() => setToast(name + " report is a preview only.")}><Icon/><b>{name}</b><span>{desc}</span><small>Open report <ArrowUpRight size={13}/></small></button>)}
                </div>
              ) : (
                <section className="ad-table-panel">
                  <div className="ad-table-toolbar"><div className="ad-record-count"><b>{visibleRows.length}</b> records <span>·</span> Preview dataset</div><div className="ad-table-tools"><label className="ad-search"><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={"Search " + config.title.toLowerCase()}/></label><button className="ad-filter-button" onClick={() => setQuery("")}><Filter size={15}/> Clear</button></div></div>
                  <div className="ad-table-scroll"><table><thead><tr>{config.columns.map(([,label]) => <th key={label}>{label}</th>)}</tr></thead><tbody>
                    {visibleRows.map((row,index) => <tr key={index}>{config.columns.map(([key]) => <td key={key}>{key === "status" || key === "stage" ? <StatusPill value={row[key]}/> : key === "name" || key === "title" || key === "candidate" || key === "employee" || key === "action" ? <b className="ad-cell-primary">{row[key] || "—"}</b> : <span>{row[key] || "—"}</span>}</td>)}</tr>)}
                    {!visibleRows.length && <tr><td className="ad-empty" colSpan={config.columns.length}>No matching records found.</td></tr>}
                  </tbody></table></div>
                  <div className="ad-table-footer"><span>Showing {visibleRows.length} of {(rows[active] || []).length} records</span><div><button disabled><ChevronLeft size={15}/></button><button className="current">1</button><button disabled>2</button><button disabled><ChevronRight size={15}/></button></div></div>
                </section>
              )}
            </>
          )}
          <footer className="ad-footer"><span>© 2026 BEAUZEAD LTD · Administration workspace</span><span><i/> Preview interface · Data is not connected</span></footer>
        </main>
      </div>

      {modalOpen && (
        <div className="ad-modal-backdrop" onClick={() => setModalOpen(false)}>
          <section className="ad-modal" onClick={event => event.stopPropagation()}>
            <div className="ad-modal-heading"><div><span className="ad-eyebrow">CREATE RECORD</span><h2>{pageConfig[active]?.action || "New record"}</h2><p>Add an item to the current preview dataset.</p></div><button onClick={() => setModalOpen(false)} aria-label="Close"><X size={19}/></button></div>
            <form onSubmit={submitRecord}>
              <div className="ad-modal-fields">{(modalFields[active] || []).map(([key,label]) => <label key={key}>{label}<input required={key !== "status"} value={form[key] || ""} onChange={event => setForm(current => ({...current,[key]:event.target.value}))} placeholder={"Enter " + label.toLowerCase()}/></label>)}</div>
              <div className="ad-modal-actions"><button type="button" className="ad-button secondary" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="ad-button primary"><Plus size={16}/>Add to preview</button></div>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="ad-toast"><Check size={16}/>{toast}</div>}
    </div>
  );
}

export default AdminDashboard;
