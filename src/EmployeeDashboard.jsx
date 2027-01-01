import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CircleUserRound, Clock3, LogOut, Menu, ShieldCheck, X, ArrowRight, CalendarPlus, Wallet, FileText, RefreshCw, CheckCircle2, AlertCircle, Bell, MapPin } from "lucide-react";
import { supabase } from "./supabase";
import EmployeeRecords from "./EmployeeRecords.jsx";
import MessengerWidget from "./MessengerWidget.jsx";
import EmployeeHRInfo from "./EmployeeHRInfo.jsx";
import "./EmployeeDashboard.css";

const money = (amount, currency) => {
  if (amount == null) return "—";
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "USD", maximumFractionDigits: 2 }).format(Number(amount)); }
  catch { return (currency || "") + " " + Number(amount).toLocaleString(); }
};
const dateLabel = value => value ? new Date(value + (value.length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"}) : "—";
const timeLabel = value => value ? new Date(value).toLocaleString(undefined,{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}) : "—";
const durationLabel = seconds => {
  if (seconds == null) return "In progress";
  const mins = Math.max(0, Math.floor(Number(seconds) / 60));
  return Math.floor(mins / 60) + "h " + String(mins % 60).padStart(2,"0") + "m";
};
const errorText = (error, fallback) => error?.message || fallback;

export default function EmployeeDashboard({ profile }) {
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [openAttendance, setOpenAttendance] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [salary, setSalary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [leaveForm, setLeaveForm] = useState({ leave_type_code:"",start_date:"",end_date:"",reason:"" });
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileTab, setProfileTab] = useState("personal");
  const [attendancePeriod,setAttendancePeriod]=useState("current");
  const [attendanceShift,setAttendanceShift]=useState("all");
  const [shiftName,setShiftName]=useState("");
  const [previewLocation,setPreviewLocation]=useState(null);
  const [workTasks,setWorkTasks]=useState([]);
  const [taskTitle,setTaskTitle]=useState("");
  const [taskDescription,setTaskDescription]=useState("");
  const [taskSaving,setTaskSaving]=useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [employeeResult, attendanceResult, openAttendanceResult, typesResult, leaveResult, salaryResult, shiftResult, tasksResult] = await Promise.all([
        supabase.from("employees").select("id,employee_code,full_name,email,phone,job_title,work_shift_code,joining_date,compensation_amount,compensation_currency,compensation_frequency,status,company_id,branch_id,department_id,company:companies(name),branch:branches(name)").eq("id",profile.employee_id).maybeSingle(),
        supabase.from("attendance_records").select("id,attendance_date,clock_in_at,clock_out_at,worked_seconds,check_in_latitude,check_in_longitude,check_in_location").eq("employee_id",profile.employee_id).order("attendance_date",{ascending:false}),
        supabase.from("attendance_records").select("id,attendance_date,clock_in_at,clock_out_at,worked_seconds").eq("employee_id",profile.employee_id).is("clock_out_at",null).order("clock_in_at",{ascending:false}).limit(1),
        supabase.from("leave_types").select("code,name,description").eq("is_active",true).order("sort_order").order("name"),
        supabase.from("leave_requests").select("id,leave_type_code,start_date,end_date,reason,status,reviewer_note,created_at,leave_type:leave_types(name)").eq("employee_id",profile.employee_id).order("created_at",{ascending:false}).limit(50),
        supabase.rpc("get_my_salary_estimate"),
        supabase.from("work_shifts").select("code,name").eq("is_active",true),
        supabase.from("employee_work_tasks").select("id,attendance_record_id,title,description,status,created_at,completed_at").eq("employee_id",profile.employee_id).order("created_at",{ascending:false}).limit(100),
      ]);
      if (employeeResult.error || !employeeResult.data) {
        setError(errorText(employeeResult.error,"Your employee record could not be found."));
        return;
      }
      setEmployee(employeeResult.data);
      if(tasksResult.error) setError(errorText(tasksResult.error,"Work tasks could not be loaded."));
      else setWorkTasks(tasksResult.data||[]);
      setShiftName((shiftResult.data||[]).find(s=>s.code===employeeResult.data.work_shift_code)?.name||employeeResult.data.work_shift_code||"Assigned shift");
      if (attendanceResult.error) setError(errorText(attendanceResult.error,"Attendance history could not be loaded."));
      else setAttendance(attendanceResult.data || []);
      if (openAttendanceResult.error) setError(errorText(openAttendanceResult.error,"Open attendance session could not be checked."));
      else setOpenAttendance(openAttendanceResult.data?.[0] || null);
      if (typesResult.error) setError(errorText(typesResult.error,"Leave types could not be loaded."));
      else setLeaveTypes(typesResult.data || []);
      if (leaveResult.error) setError(errorText(leaveResult.error,"Leave requests could not be loaded."));
      else setLeaveRequests(leaveResult.data || []);
      if (salaryResult.error) setError(errorText(salaryResult.error,"Salary calculation could not be loaded."));
      else setSalary(Array.isArray(salaryResult.data) ? salaryResult.data[0] || null : salaryResult.data || null);
    } catch (e) {
      setError(errorText(e,"Could not load employee workspace."));
    } finally {
      setLoading(false);
    }
  },[profile.employee_id]);

  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  useEffect(()=>{if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(p=>setPreviewLocation({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy}),()=>setPreviewLocation(null),{enableHighAccuracy:true,timeout:12000,maximumAge:60000});},[]);

  useEffect(()=>{let active=true;load().catch(e=>{if(active){setError(e?.message||"Could not load employee workspace.");setLoading(false);}});return()=>{active=false;};},[load]);

  const openSession = openAttendance;
  const todayKey=new Date().toISOString().slice(0,10);
  const todayAttendance=attendance.find(row=>row.attendance_date===todayKey)||null;
  const taskAttendanceId=openSession?.id||todayAttendance?.id||null;
  const completedToday = useMemo(()=>attendance.some(row=>row.attendance_date===new Date().toISOString().slice(0,10)&&row.clock_out_at),[attendance]);
  const attendanceRows=useMemo(()=>attendance.filter(r=>{if(attendanceShift!=="all"&&attendanceShift!==(employee?.work_shift_code||"general"))return false;if(attendancePeriod==="all")return true;const d=new Date(r.attendance_date+"T12:00:00"),n=new Date(),m=new Date(n.getFullYear(),n.getMonth()-(attendancePeriod==="last"?1:0),1);return d.getFullYear()===m.getFullYear()&&d.getMonth()===m.getMonth();}),[attendance,attendancePeriod,attendanceShift,employee?.work_shift_code]);
  const attendanceStats=useMemo(()=>{const done=attendanceRows.filter(r=>r.clock_out_at&&r.worked_seconds!=null),secs=done.reduce((a,r)=>a+Number(r.worked_seconds),0);return {average:done.length?durationLabel(secs/done.length):"0h 00m",working:String(attendanceRows.length).padStart(2,"0"),present:String(attendanceRows.length).padStart(2,"0"),absent:"—"};},[attendanceRows]);
  const signOut = async()=>{await supabase.auth.signOut();window.location.assign("/sign-in");};

  const markAttendance = async action => {
    setBusy(true);setNotice(null);
    try {
      const coords=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(p=>resolve({p_latitude:p.coords.latitude,p_longitude:p.coords.longitude,p_accuracy_m:p.coords.accuracy,p_location:"GPS"}),()=>reject(new Error("Location permission is required to record attendance.")),{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
      const {data,error:rpcError}=await supabase.rpc(action==="start"?"mark_my_attendance_start":"mark_my_attendance_end",coords);
      if(rpcError) throw rpcError;
      setNotice({type:"success",text:action==="start"?"Clock-in recorded using the secure server timestamp.":"Clock-out recorded using the secure server timestamp."});
      await load();
    } catch(e) {setNotice({type:"error",text:errorText(e,"Attendance could not be saved.")});}
    finally {setBusy(false);}
  };

  const addWorkTask = async event => {
    event.preventDefault();setNotice(null);
    const title=taskTitle.trim(),description=taskDescription.trim();
    if(!openSession){setNotice({type:"error",text:"Clock in before adding a work task."});return;}
    if(title.length<3){setNotice({type:"error",text:"Enter a task title with at least 3 characters."});return;}
    setTaskSaving(true);
    try{
      const {data,error:insertError}=await supabase.from("employee_work_tasks").insert({employee_id:profile.employee_id,attendance_record_id:openSession.id,title,description:description||null}).select("id,attendance_record_id,title,description,status,created_at,completed_at").single();
      if(insertError)throw insertError;
      setWorkTasks(rows=>[data,...rows]);setTaskTitle("");setTaskDescription("");
      setNotice({type:"success",text:"Work task added to this attendance session."});
    }catch(e){setNotice({type:"error",text:errorText(e,"Could not add work task.")});}
    finally{setTaskSaving(false);}
  };

  const completeWorkTask = async task => {
    setNotice(null);
    try{
      const {data,error:updateError}=await supabase.from("employee_work_tasks").update({status:"completed",completed_at:new Date().toISOString()}).eq("id",task.id).eq("employee_id",profile.employee_id).select("id,status,completed_at").single();
      if(updateError)throw updateError;
      setWorkTasks(rows=>rows.map(row=>row.id===task.id?{...row,...data}:row));
      setNotice({type:"success",text:"Task marked as completed."});
    }catch(e){setNotice({type:"error",text:errorText(e,"Could not update task status.")});}
  };

  const submitLeave = async event => {
    event.preventDefault();setNotice(null);
    if(!leaveForm.leave_type_code||!leaveForm.start_date||!leaveForm.end_date||leaveForm.end_date<leaveForm.start_date||leaveForm.reason.trim().length<10){
      setNotice({type:"error",text:"Choose a leave type, valid dates and provide a reason of at least 10 characters."});return;
    }
    setLeaveSaving(true);
    try {
      const {error:insertError}=await supabase.from("leave_requests").insert({
        employee_id:profile.employee_id,leave_type_code:leaveForm.leave_type_code,
        start_date:leaveForm.start_date,end_date:leaveForm.end_date,reason:leaveForm.reason.trim()
      });
      if(insertError) throw insertError;
      setLeaveForm({leave_type_code:"",start_date:"",end_date:"",reason:""});
      setNotice({type:"success",text:"Your leave request has been submitted to HR."});
      await load();
    } catch(e) {setNotice({type:"error",text:errorText(e,"Leave request could not be submitted.")});}
    finally {setLeaveSaving(false);}
  };

  const nav=[
    {id:"overview",label:"Overview",icon:Clock3},
    {id:"attendance",label:"Attendance",icon:CalendarDays},
    {id:"leave",label:"Leave requests",icon:CalendarPlus},
    {id:"company_policies",label:"Policies & holidays",icon:ShieldCheck},
    {id:"profile",label:"My profile",icon:CircleUserRound}
  ];

  return (
    <div className="employee-dashboard">
      <aside className={sidebarOpen?"employee-sidebar is-open":"employee-sidebar"}>
        <div className="employee-brand"><img src="/beauzead-wordmark.png" alt="BEAUZEAD"/><span>EMPLOYEE PORTAL</span></div>
        <div className="employee-nav-label">WORKSPACE</div>
        <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.id} className={section===item.id?"active":""} onClick={()=>{setSection(item.id);setSidebarOpen(false);setNotice(null);}}><Icon size={17}/>{item.label}</button>;})}</nav>
        <div className="employee-sidebar-bottom"><button className="employee-logout" onClick={signOut}><LogOut size={16}/>Sign out</button></div>
      </aside>
      {sidebarOpen&&<button className="employee-sidebar-scrim" aria-label="Close navigation" onClick={()=>setSidebarOpen(false)}/>}
      <main className="employee-main">
        <header className="employee-topbar"><button className="employee-menu-button" onClick={()=>setSidebarOpen(value=>!value)} aria-label="Toggle navigation">{sidebarOpen?<X size={20}/>:<Menu size={20}/>}</button><div className="employee-topbar-brand"><span>BEAUZEAD LTD</span><b>Employee workspace</b></div><div className="employee-topbar-branch"><span>ASSIGNED BRANCH</span><b>{employee?.branch?.name || "Branch not assigned"}</b></div><div className="employee-topbar-datetime"><b>{now.toLocaleDateString(undefined,{weekday:"short",day:"2-digit",month:"short",year:"numeric"})}</b><span>{now.toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</span></div><div className="employee-notification-wrap"><button className="employee-notification-button" aria-label="Notifications" title="Notifications" onClick={()=>setNotificationsOpen(v=>!v)}><Bell size={19}/></button>{notificationsOpen&&<div className="employee-notification-popover"><b>Notifications</b><p>No new notifications.</p></div>}</div><button className="employee-top-signout" onClick={signOut}><LogOut size={15}/>Sign out</button></header>
        <div className="employee-content">
          
          {notice&&<div className={"employee-notice "+notice.type} role="status">{notice.type==="success"?<CheckCircle2 size={17}/>:<AlertCircle size={17}/>}<span>{notice.text}</span><button onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={15}/></button></div>}
          {loading?<div className="employee-loading">Loading your employee information…</div>:error?<div className="employee-error">{error}<button onClick={load}><RefreshCw size={14}/>Retry</button></div>:employee&&(
            <>
              {section==="overview"&&<>
                <div className="employee-stat-grid">
                  <article><span>EMPLOYEE ID</span><b>{employee.employee_code}</b><small>Official employee reference</small></article>
                  <article><span>DESIGNATION</span><b>{employee.job_title}</b><small>Your current position</small></article>
                  <article><span>JOINING DATE</span><b>{dateLabel(employee.joining_date)}</b><small>Employment start date</small></article>
                  <article><span>EMPLOYMENT STATUS</span><b className="employee-status">{employee.status}</b><small>Current record status</small></article>
                </div>
                <div className="employee-stat-grid employee-stat-grid-three">
                  <article><span>ATTENDANCE TODAY</span><b>{openSession?"Clocked in":completedToday?"Completed":"Not started"}</b><small>{openSession?"Started "+timeLabel(openSession.clock_in_at):"Server-recorded attendance"}</small></article>
                  <article><span>WORKED HOURS THIS PERIOD</span><b>{salary?.worked_hours!=null?Number(salary.worked_hours).toFixed(2)+" h":"—"}</b><small>{salary?.salary_basis==="hourly"?"Completed clock-in/out sessions":"Tracked for attendance"}</small></article>
                  <article><span>ESTIMATED GROSS PAY</span><b>{salary?money(salary.calculated_gross,salary.salary_currency):"—"}</b><small>{salary?dateLabel(salary.period_start)+" – "+dateLabel(salary.period_end):"Salary estimate unavailable"}</small></article>
                </div>
                <section className="employee-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">EMPLOYMENT INFORMATION</span><h2>Your employment details</h2></div><CalendarDays size={20}/></div><div className="employee-details-grid"><div><span>Full name</span><b>{employee.full_name}</b></div><div><span>Email address</span><b>{employee.email||"Not provided"}</b></div><div><span>Contact number</span><b>{employee.phone||"Not provided"}</b></div><div><span>Salary basis</span><b>{money(employee.compensation_amount,employee.compensation_currency)} / {employee.compensation_frequency}</b></div><div><span>Company</span><b>{employee.company?.name||"—"}</b></div><div><span>Branch</span><b>{employee.branch?.name||"—"}</b></div></div>{salary&&<p className="employee-calculation-note"><Wallet size={15}/>{salary.calculation_note}</p>}</section>
              </>}
              {section==="attendance"&&<>{/* attendance log redesign */}<section className="clock-workspace"><div className="clock-workspace-heading"><div><span className="clock-eyebrow">ATTENDANCE CONTROL</span><h2>Clock In / Out</h2><p>Record your work hours and verify your location.</p></div><span className={"clock-state-pill "+(openSession?"clock-state-active":completedToday?"clock-state-done":"")}>{openSession?"● CLOCKED IN":completedToday?"✓ COMPLETED":"● NOT CLOCKED IN"}</span></div><div className="clock-workspace-content"><div className="clock-location-card"><div className="clock-card-heading"><div><b>LOCATION VERIFICATION</b><small>Your current position for attendance</small></div><span className={previewLocation?"clock-gps-ok":"clock-gps-wait"}>{previewLocation?"GPS READY":"GPS UNAVAILABLE"}</span></div>{previewLocation?<iframe title="Your current location map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={"https://www.openstreetmap.org/export/embed.html?bbox="+(previewLocation.lng-0.006)+","+(previewLocation.lat-0.004)+","+(previewLocation.lng+0.006)+","+(previewLocation.lat+0.004)+"&layer=mapnik&marker="+previewLocation.lat+","+previewLocation.lng}/>:<div className="clock-map-placeholder"><MapPin size={28}/><b>Location permission required</b><span>Enable location access to verify your attendance.</span><button type="button" className="clock-location-retry" onClick={()=>navigator.geolocation?.getCurrentPosition(p=>setPreviewLocation({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy}),()=>setPreviewLocation(null),{enableHighAccuracy:true,timeout:15000,maximumAge:0})}>USE MY CURRENT LOCATION</button></div>}<div className="clock-location-meta"><span className="clock-location-pin"><MapPin size={18}/></span><div><b>{employee.branch?.name||"Assigned branch"}</b><small>{previewLocation?previewLocation.lat.toFixed(5)+", "+previewLocation.lng.toFixed(5)+" · Accuracy ±"+Math.round(previewLocation.accuracy)+" m":"Your device location has not been captured"}</small></div></div></div><div className="clock-side-panel"><div className="clock-status-card"><div><b>CURRENT STATUS</b><p>{openSession?"Clocked in at "+timeLabel(openSession.clock_in_at):completedToday?"Your attendance is completed for today":"You have not clocked in today."}</p></div><span className={"clock-status-indicator "+(openSession?"active":completedToday?"done":"")}></span></div><div className="clock-schedule-card"><div className="clock-card-heading"><div><b>TODAY’S SCHEDULE</b><small>Your assigned working shift</small></div><span className="clock-shift-pill">ASSIGNED SHIFT</span></div><h3>{shiftName||"Assigned shift"}</h3><div className="clock-schedule-location"><MapPin size={15}/>{employee.branch?.name||"Assigned branch"}</div>{openSession&&<div className="clock-checkin-time">Clocked in at <b>{timeLabel(openSession.clock_in_at)}</b></div>}</div><div className="clock-task-card"><div className="clock-card-heading"><div><b>WORK TASKS</b><small>{openSession?"Add and track tasks during this shift":"Clock in to start adding tasks"}</small></div><span className="clock-task-count">{workTasks.filter(t=>t.attendance_record_id===taskAttendanceId&&t.status==="completed").length}/{workTasks.filter(t=>t.attendance_record_id===taskAttendanceId).length} DONE</span></div><form className="clock-task-form" onSubmit={addWorkTask}><input aria-label="Task title" value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="What are you working on?" maxLength={160} disabled={!openSession||taskSaving}/><textarea aria-label="Task details" value={taskDescription} onChange={e=>setTaskDescription(e.target.value)} placeholder="Task details (optional)" rows="2" maxLength={2000} disabled={!openSession||taskSaving}/><button type="submit" disabled={!openSession||taskSaving||taskTitle.trim().length<3}>{taskSaving?"ADDING…":"＋ ADD TASK"}</button></form><div className="clock-task-list">{workTasks.filter(t=>t.attendance_record_id===taskAttendanceId).map(task=><div className={"clock-task-item "+(task.status==="completed"?"is-complete":"")} key={task.id}><div><b>{task.title}</b>{task.description&&<small>{task.description}</small>}<span>{task.status==="completed"?"Completed":"In progress"} · {new Date(task.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span></div>{task.status!=="completed"&&<button type="button" onClick={()=>completeWorkTask(task)}>MARK DONE</button>}</div>)}{openSession&&!workTasks.some(t=>t.attendance_record_id===taskAttendanceId)&&<p className="clock-task-empty">No tasks added to this shift yet.</p>}</div></div><div className="clock-action-wrap"><button className={"clock-action-button "+(openSession?"clock-action-checkout":"")} disabled={busy||(!openSession&&completedToday)||!previewLocation} onClick={()=>markAttendance(openSession?"end":"start")}><span>{busy?"…":openSession?"Ⅱ":"▶"}</span>{busy?"PLEASE WAIT…":openSession?"CLOCK OUT":"CLOCK IN"}</button><p className="clock-gps-note">{!previewLocation?"Allow location access to enable attendance marking.":"Your location is securely recorded when you clock in or out."}</p></div></div></div></section><section className="attendance-log-page"><div className="attendance-log-heading"><div><span className="employee-eyebrow">YOUR WORK RECORD</span><h2>Attendance Log</h2><p>Review your daily attendance, working hours and recorded location.</p></div><label>SHIFT<select value={attendanceShift} onChange={e=>setAttendanceShift(e.target.value)}><option value="all">All Shifts</option><option value={employee.work_shift_code||"general"}>{shiftName||employee.work_shift_code||"Assigned shift"}</option></select></label><label>PERIOD<select value={attendancePeriod} onChange={e=>setAttendancePeriod(e.target.value)}><option value="current">Current Month</option><option value="last">Last Month</option><option value="all">All Records</option></select></label></div><div className="attendance-summary-grid"><article><span>◷</span><div><small>AVERAGE DAILY HOURS</small><b>{attendanceStats.average}</b></div></article><article><span>▦</span><div><small>TOTAL WORKING DAYS</small><b>{attendanceStats.working}</b></div></article><article><span>✓</span><div><small>TOTAL PRESENT DAYS</small><b>{attendanceStats.present}</b></div></article><article><span>●</span><div><small>TOTAL ABSENT DAYS</small><b>{attendanceStats.absent}</b></div></article></div><div className="attendance-table-card"><div className="attendance-table-scroll"><table className="attendance-log-table"><thead><tr><th>Date</th><th>Shift</th><th>Check In</th><th>Check Out</th><th>Working Hours</th><th>Location</th><th>Status</th></tr></thead><tbody>{attendanceRows.map(row=><tr key={row.id}><td>{dateLabel(row.attendance_date)}</td><td>{shiftName||employee.work_shift_code||"Assigned shift"}</td><td>{row.clock_in_at?new Date(row.clock_in_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}</td><td>{row.clock_out_at?new Date(row.clock_out_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"In progress"}</td><td>{durationLabel(row.worked_seconds)}</td><td><span className="attendance-location"><MapPin size={14}/>{row.check_in_location||(row.check_in_latitude!=null?row.check_in_latitude.toFixed(4)+", "+row.check_in_longitude.toFixed(4):"Not recorded")}</span></td><td><span className={"attendance-status "+(row.clock_out_at?"present":"progress")}>{row.clock_out_at?"Present":"In progress"}</span></td></tr>)}{!attendanceRows.length&&<tr><td colSpan="7">No attendance records for this period.</td></tr>}</tbody></table></div><div className="attendance-table-footer"><span>Showing {attendanceRows.length} entries</span><button type="button" disabled={!attendanceRows.length} onClick={()=>{const rows=[["Date","Shift","Check In","Check Out","Working Hours","Location","Status"],...attendanceRows.map(r=>[r.attendance_date,employee.work_shift?.name||employee.work_shift_code||"",r.clock_in_at||"",r.clock_out_at||"",durationLabel(r.worked_seconds),r.check_in_location||"",r.clock_out_at?"Present":"In progress"])];const csv=rows.map(row=>row.map(v=>String(v).replaceAll(String.fromCharCode(34),String.fromCharCode(34)+String.fromCharCode(34))).map(v=>String.fromCharCode(34)+v+String.fromCharCode(34)).join(",")).join(String.fromCharCode(13,10));const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="beauzead-attendance.csv";a.click();URL.revokeObjectURL(url);}}>↓ Export</button></div></div></section></>}{section==="leave"&&<>
                <section className="employee-panel employee-leave-form-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">TIME OFF</span><h2>Request leave</h2></div><CalendarPlus size={20}/></div><form className="employee-leave-form" onSubmit={submitLeave}><label>Leave type<select required value={leaveForm.leave_type_code} onChange={e=>setLeaveForm(v=>({...v,leave_type_code:e.target.value}))}><option value="">Select leave type</option>{leaveTypes.map(type=><option key={type.code} value={type.code}>{type.name}</option>)}</select></label><div className="employee-leave-date-row"><label>Start date<input type="date" required min={employee.joining_date} value={leaveForm.start_date} onChange={e=>setLeaveForm(v=>({...v,start_date:e.target.value}))}/></label><label>End date<input type="date" required min={leaveForm.start_date||employee.joining_date} value={leaveForm.end_date} onChange={e=>setLeaveForm(v=>({...v,end_date:e.target.value}))}/></label></div><label>Reason<textarea rows={4} minLength={10} maxLength={2000} required value={leaveForm.reason} onChange={e=>setLeaveForm(v=>({...v,reason:e.target.value}))} placeholder="Explain the reason for your leave request (at least 10 characters)."/></label><button className="employee-submit-leave" type="submit" disabled={leaveSaving||!leaveTypes.length}>{leaveSaving?"Submitting request…":"Submit leave request"}<ArrowRight size={15}/></button>{!leaveTypes.length&&<small className="employee-form-hint">No active leave types are configured. Contact HR.</small>}</form></section>
                <section className="employee-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">REQUEST HISTORY</span><h2>Your leave requests</h2></div><CalendarDays size={20}/></div><div className="employee-record-list">{leaveRequests.map(row=><article className="employee-leave-row" key={row.id}><div><b>{row.leave_type?.name||row.leave_type_code}</b><small>{dateLabel(row.start_date)} – {dateLabel(row.end_date)}</small><small>{row.reason}</small>{row.reviewer_note&&<small className="employee-review-note">HR note: {row.reviewer_note}</small>}</div><span className={"employee-leave-status "+row.status}>{row.status}</span></article>)}{!leaveRequests.length&&<p className="employee-empty">You have not submitted any leave requests.</p>}</div></section>
              </>}
              {section==="company_policies"&&<EmployeeHRInfo/>}
              {section==="profile"&&<><div className="employee-profile-tabs"><button className={profileTab==="personal"?"active":""} onClick={()=>setProfileTab("personal")}><CircleUserRound size={15}/>Personal details</button><button className={profileTab==="documents"?"active":""} onClick={()=>setProfileTab("documents")}><FileText size={15}/>Documents</button><button className={profileTab==="bank"?"active":""} onClick={()=>setProfileTab("bank")}><Wallet size={15}/>Bank details</button></div>{profileTab==="personal"?<section className="employee-panel"><div className="employee-panel-heading"><div><span className="employee-eyebrow">PERSONAL RECORD</span><h2>My personal details</h2></div><CircleUserRound size={20}/></div><div className="employee-details-grid"><div><span>Full name</span><b>{employee.full_name}</b></div><div><span>Employee ID</span><b>{employee.employee_code}</b></div><div><span>Email address</span><b>{employee.email||"Not provided"}</b></div><div><span>Contact number</span><b>{employee.phone||"Not provided"}</b></div><div><span>Designation</span><b>{employee.job_title}</b></div><div><span>Joining date</span><b>{dateLabel(employee.joining_date)}</b></div><div><span>Salary</span><b>{money(employee.compensation_amount,employee.compensation_currency)} / {employee.compensation_frequency}</b></div><div><span>Employment status</span><b className="employee-status">{employee.status}</b></div><div><span>Company</span><b>{employee.company?.name||"—"}</b></div><div><span>Branch</span><b>{employee.branch?.name||"—"}</b></div></div><p className="employee-profile-note"><ShieldCheck size={15}/> For corrections to your employee record, contact your HR administrator.</p></section>:<EmployeeRecords employee={employee} mode="employee"/>}</>}
            </>
          )}
          <MessengerWidget profile={profile}/>
          <footer className="employee-footer">© {new Date().getFullYear()} BEAUZEAD LTD · Employee self-service</footer>
        </div>
      </main>
    </div>
  );
}
