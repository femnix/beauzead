import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity, ArrowUpRight, Banknote, Bell, BriefcaseBusiness, Building2,
  CalendarDays, CalendarCheck, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardList, Clock3, Download, Filter, GitBranch,
  LayoutDashboard, LockKeyhole, LogOut, Menu, MoreHorizontal, Network,
  Plus, Search, Settings, ShieldCheck, UserCog, UserRound, Users, Wallet, X,
  BarChart3, MapPin, FileText, Database, Pencil, Eye
} from "lucide-react";
import { supabase } from "./supabase";
import AdminHiringPanel from "./AdminHiringPanel.jsx";
import AdminAttendanceLeave from "./AdminAttendanceLeave.jsx";
import AdminPayrollPanel from "./AdminPayrollPanel.jsx";
import AdminHRSettings from "./AdminHRSettings.jsx";
import MessengerWidget from "./MessengerWidget.jsx";
import EmployeeRecords from "./EmployeeRecords.jsx";
import "./AdminDashboard.css";

const navGroups = [
  { label: "Workspace", items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }] },
  { label: "People", items: [
    { id: "users", label: "User management", icon: Users },
    { id: "employees", label: "Employees", icon: UserRound },
  ]},
  { label: "Talent acquisition", items: [
    { id: "jobs", label: "Job listings", icon: BriefcaseBusiness },
    { id: "applicants", label: "Applicants", icon: UserCog },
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
    { id: "hr_policies", label: "HR policies & holidays", icon: CalendarDays },
    { id: "payroll", label: "Payroll", icon: Wallet },
  ]},
  { label: "Governance", items: [
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "audit", label: "Audit log", icon: ClipboardList },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "master_data", label: "Master data", icon: Database },
  ]},
];

const pageConfig = {
  users: { title: "User management", eyebrow: "PEOPLE", description: "Manage portal accounts, access status and company assignments.", action: "Add user", columns: [["name","Name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"],["lastActive","Last active"]] },
  employees: { title: "Employees", eyebrow: "PEOPLE", description: "Maintain employee records, reporting lines and employment details.", action: "Add employee", columns: [["name","Employee"],["employeeId","Employee ID"],["email","Email"],["jobTitle","Designation"],["salary","Salary"],["department","Department"],["employeeType","Employee type"],["workShift","Work shift"],["country","Country"],["educationLevel","Education"],["maritalStatus","Marital status"],["company","Company"],["branch","Branch"],["status","Status"],["actions","Actions"]] },
  jobs: { title: "Job listings", eyebrow: "TALENT ACQUISITION", description: "Create vacancies and monitor applications across the group.", action: "Create job", columns: [["title","Position"],["jobCategory","Job category"],["department","Department"],["company","Company"],["employmentType","Employment type"],["workArrangement","Work arrangement"],["applicants","Applicants"],["location","Location"],["status","Status"]] },
  applicants: { title: "Applicants", eyebrow: "TALENT ACQUISITION", description: "Review public job applications, applicant details and uploaded CVs.", action: "Export applicants", columns: [["name","Applicant"],["position","Applied for"],["email","Email"],["phone","Contact number"],["applied","Applied"],["status","Status"]] },
  interviews: { title: "Interviews", eyebrow: "TALENT ACQUISITION", description: "Coordinate interview schedules, panels and candidate outcomes.", action: "Schedule interview", columns: [["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]] },
  companies: { title: "Companies", eyebrow: "ORGANISATION", description: "Manage registered companies across the group.", action: "Add company", columns: [["name","Company name"],["registrationNo","Registration No."],["country","Country"],["status","Status"]] },
  departments: { title: "Departments", eyebrow: "ORGANISATION", description: "Organise teams, department heads and company ownership.", action: "Add department", columns: [["name","Department"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]] },
  roles: { title: "Roles & permissions", eyebrow: "GOVERNANCE", description: "Review access roles and their organisation-level scope.", action: "Create role", columns: [["name","Role"],["scope","Scope"],["users","Assigned users"],["permissions","Permissions"],["status","Status"]] },
  branches: { title: "Branch management", eyebrow: "ORGANISATION", description: "View existing company branches and register new office locations.", action: "Add branch", columns: [["branchCode","Branch ID"],["name","Branch name"],["city","City"],["state","State"],["country","Country"],["pincode","Pincode"],["status","Status"],["actions","Actions"]] },
  attendance: { title: "Attendance & leave", eyebrow: "OPERATIONS", description: "Review attendance summaries and employee leave requests.", action: "Add entry", columns: [["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]] },
  hr_policies: { title: "HR policies & holidays", eyebrow: "PEOPLE GOVERNANCE", description: "Manage company holidays, branch holidays, HR rules and leave entitlements.", action: "Add policy", columns: [] },
  payroll: { title: "Payroll", eyebrow: "FINANCE", description: "Review payroll periods, employee pay records and payment status.", action: "Prepare payroll", columns: [["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]] },
  reports: { title: "Reports", eyebrow: "INSIGHTS", description: "Explore workforce, recruitment, attendance and payroll reporting.", action: "Export report", columns: [["name","Report"],["category","Category"],["frequency","Frequency"],["updated","Last updated"],["owner","Owner"],["status","Status"]] },
  audit: { title: "Audit log", eyebrow: "GOVERNANCE", description: "Review administrative activity and important account changes.", action: "Export log", columns: [["action","Activity"],["actor","Performed by"],["target","Record"],["date","Date"],["ip","IP address"],["status","Result"]] },
  settings: { title: "Settings", eyebrow: "ADMINISTRATION", description: "Configure organisation-wide preferences and administration defaults.", action: "Save settings", columns: [["setting","Setting"],["description","Description"],["value","Current value"],["updated","Last updated"],["status","Status"]] },
  master_data: { title: "Master data", eyebrow: "ADMINISTRATION", description: "Manage the reference data used across employee, recruitment and organisation forms.", action: "Add record", columns: [] },
};

const modalFields = {
  users:[["name","Full name"],["userId","User ID"],["role","Role"],["company","Company"],["status","Status"]],
  employees:[["name","Employee name"]],
  jobs:[["title","Job title"],["department","Department"],["company","Company"],["applicants","Applicants"],["location","Location"],["status","Status"]],
  candidates:[["name","Candidate name"],["position","Position"],["source","Source"],["applied","Applied date"],["stage","Stage"],["status","Status"]],
  interviews:[["candidate","Candidate"],["position","Position"],["interviewer","Interviewer"],["date","Date"],["time","Time"],["status","Status"]],
  companies:[["name","Company name"],["registration_no","Registration No."],["country_iso2","Country"]],
  departments:[["name","Department name"],["company","Company"],["head","Department head"],["members","Team size"],["status","Status"]],
  roles:[["name","Role name"],["scope","Access scope"],["users","Assigned users"],["permissions","Permission summary"],["status","Status"]],
  attendance:[["employee","Employee"],["date","Date"],["checkIn","Check-in"],["checkOut","Check-out"],["leave","Leave balance"],["status","Status"]],
  payroll:[["employee","Employee"],["employeeId","Employee ID"],["period","Pay period"],["gross","Gross pay"],["net","Net pay"],["status","Status"]],
};

const masterDataCatalogs = {
  countries: {
    label: "Countries", table: "countries", key: "iso2", orderBy: "name",
    select: "iso2,iso3,name,phone_code,currency_code,is_active,sort_order,currency:currencies!countries_currency_code_fkey(code,name,symbol)",
    columns: [["name","Country"],["iso2","ISO-2"],["iso3","ISO-3"],["phone_code","Phone code"],["currencyDisplay","Currency"],["status","Status"]],
    fields: [
      {key:"iso2",label:"ISO alpha-2 code",type:"text",required:true,maxLength:2,uppercase:true},
      {key:"iso3",label:"ISO alpha-3 code",type:"text",required:true,maxLength:3,uppercase:true},
      {key:"name",label:"Country name",type:"text",required:true,maxLength:100},
      {key:"phone_code",label:"Phone code",type:"text",placeholder:"e.g. +44"},
      {key:"currency_code",label:"Default currency",type:"select",optionsKey:"currencies"},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  currencies: {
    label: "Currencies", table: "currencies", key: "code", orderBy: "name",
    columns: [["code","Code"],["name","Currency"],["symbol","Symbol"],["decimal_places","Decimals"],["status","Status"]],
    fields: [
      {key:"code",label:"ISO currency code",type:"text",required:true,maxLength:3,uppercase:true},
      {key:"name",label:"Currency name",type:"text",required:true,maxLength:100},
      {key:"symbol",label:"Currency symbol",type:"text",required:true,maxLength:12},
      {key:"decimal_places",label:"Decimal places",type:"number",defaultValue:2},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  job_categories: {
    label: "Job categories", table: "job_categories", key: "code", orderBy: "sort_order",
    columns: [["name","Category"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Category code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Category name",type:"text",required:true,maxLength:100},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  employee_types: {
    label: "Employee types", table: "employee_types", key: "code", orderBy: "sort_order",
    columns: [["name","Employee type"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Type code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Employee type",type:"text",required:true,maxLength:100},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  work_shifts: {
    label: "Work shifts", table: "work_shifts", key: "code", orderBy: "sort_order",
    columns: [["name","Shift"],["code","Code"],["start_time","Start"],["end_time","End"],["status","Status"]],
    fields: [
      {key:"code",label:"Shift code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Shift name",type:"text",required:true,maxLength:100},
      {key:"start_time",label:"Start time",type:"time"},
      {key:"end_time",label:"End time",type:"time"},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  leave_types: {
    label: "Leave types", table: "leave_types", key: "code", orderBy: "sort_order",
    columns: [["name","Leave type"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Leave code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Leave type",type:"text",required:true,maxLength:100},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  education_levels: {
    label: "Education levels", table: "education_levels", key: "code", orderBy: "sort_order",
    columns: [["name","Education level"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Education code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Education level",type:"text",required:true,maxLength:100},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  marital_statuses: {
    label: "Marital statuses", table: "marital_statuses", key: "code", orderBy: "sort_order",
    columns: [["name","Marital status"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Status code",type:"text",required:true,maxLength:50},
      {key:"name",label:"Marital status",type:"text",required:true,maxLength:100},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  employment_types: {
    label: "Employment types", table: "employment_types", key: "code", orderBy: "sort_order",
    columns: [["label","Employment type"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Employment code",type:"text",required:true,maxLength:40},
      {key:"label",label:"Employment type",type:"text",required:true,maxLength:80},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  work_arrangements: {
    label: "Work arrangements", table: "work_arrangements", key: "code", orderBy: "sort_order",
    columns: [["label","Work arrangement"],["code","Code"],["description","Description"],["status","Status"]],
    fields: [
      {key:"code",label:"Arrangement code",type:"text",required:true,maxLength:40},
      {key:"label",label:"Work arrangement",type:"text",required:true,maxLength:80},
      {key:"description",label:"Description",type:"textarea",maxLength:1000},
      {key:"sort_order",label:"Sort order",type:"number",defaultValue:100},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
  compensation_frequencies: {
    label: "Salary frequencies", table: "compensation_frequencies", key: "code", orderBy: "sort_order",
    columns: [["name","Salary frequency"],["code","Code"],["status","Status"]],
    fields: [{key:"code",label:"Frequency code",type:"text",required:true,maxLength:30},{key:"name",label:"Frequency name",type:"text",required:true,maxLength:60},{key:"sort_order",label:"Sort order",type:"number",defaultValue:100},{key:"is_active",label:"Active",type:"checkbox",defaultValue:true}],
  },
  designations: {
    label: "Designations", table: "designations", key: "id", orderBy: "category",
    columns: [["name","Designation"],["category","Category"],["status","Status"]],
    fields: [
      {key:"category",label:"Category",type:"text",required:true,maxLength:100},
      {key:"name",label:"Designation",type:"text",required:true,maxLength:120},
      {key:"is_active",label:"Active",type:"checkbox",defaultValue:true},
    ],
  },
};

function getInitials(name = "Admin") {
  return name.split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase();
}

function StatusTag({ value }) {
  const status = String(value || "").trim();
  const tone = /^(active|open|paid|success|present|available|ready|scheduled|enabled)$/i.test(status)
    ? "positive"
    : /^(pending|review|reviewing|submitted|shortlisted|onboarding|draft|awaiting|leave)$/i.test(status)
      ? "warning"
      : "neutral";
  return <span className={"ca-status " + tone}><i />{value || "—"}</span>;
}

function AdminDashboard({ profile }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionFromUrl = searchParams.get("section") || "overview";
  const active = Object.prototype.hasOwnProperty.call(pageConfig, sectionFromUrl) ? sectionFromUrl : "overview";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState(() => Object.fromEntries(Object.keys(pageConfig).map(key => [key, []])));
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchLoadError, setBranchLoadError] = useState("");
  const [branchCompanies, setBranchCompanies] = useState([]);
  const [branchCountries, setBranchCountries] = useState([]);
  const [branchRefresh, setBranchRefresh] = useState(0);
  const [companyCountries, setCompanyCountries] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companiesLoadError, setCompaniesLoadError] = useState("");
  const [companySaving, setCompanySaving] = useState(false);
  const [companyRefresh, setCompanyRefresh] = useState(0);
  const [branchSaving, setBranchSaving] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeeLoadError, setEmployeeLoadError] = useState("");
  const [employeeCompanies, setEmployeeCompanies] = useState([]);
  const [employeeBranches, setEmployeeBranches] = useState([]);
  const [employeeDepartments, setEmployeeDepartments] = useState([]);
  const [employeeRefresh, setEmployeeRefresh] = useState(0);
  const [employeeSaving, setEmployeeSaving] = useState(false);
  const [employeeEditingId, setEmployeeEditingId] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [credentialEmployee, setCredentialEmployee] = useState(null);
  const [credentialForm, setCredentialForm] = useState({ userId: "", password: "" });
  const [credentialSaving, setCredentialSaving] = useState(false);
  const [credentialResult, setCredentialResult] = useState(null);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobLoadError, setJobLoadError] = useState("");
  const [jobCompanies, setJobCompanies] = useState([]);
  const [jobDepartments, setJobDepartments] = useState([]);
  const [jobEmploymentTypes, setJobEmploymentTypes] = useState([]);
  const [jobWorkArrangements, setJobWorkArrangements] = useState([]);
  const [jobCategories, setJobCategories] = useState([]);
  const [jobCurrencies, setJobCurrencies] = useState([]);
  const [jobRefresh, setJobRefresh] = useState(0);
  const [jobSaving, setJobSaving] = useState(false);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [applicantsLoadError, setApplicantsLoadError] = useState("");
  const [applicantsRefresh, setApplicantsRefresh] = useState(0);
  const [applicantJobs, setApplicantJobs] = useState([]);
  const [applicantEmailRetrying, setApplicantEmailRetrying] = useState(false);
  const selectedApplicantJobId = active === "applicants" ? (searchParams.get("job") || "") : "";
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [applicantSaving, setApplicantSaving] = useState(false);
  const [applicantCvLoading, setApplicantCvLoading] = useState(false);

  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentLoadError, setDepartmentLoadError] = useState("");
  const [departmentCompanies, setDepartmentCompanies] = useState([]);
  const [departmentHeads, setDepartmentHeads] = useState([]);
  const [departmentRefresh, setDepartmentRefresh] = useState(0);
  const [departmentSaving, setDepartmentSaving] = useState(false);
  const [employeeCountries, setEmployeeCountries] = useState([]);
  const [employeeTypes, setEmployeeTypes] = useState([]);
  const [employeeShifts, setEmployeeShifts] = useState([]);
  const [employeeEducationLevels, setEmployeeEducationLevels] = useState([]);
  const [employeeMaritalStatuses, setEmployeeMaritalStatuses] = useState([]);
  const [employeeCurrencies, setEmployeeCurrencies] = useState([]);
  const [employeeFrequencies, setEmployeeFrequencies] = useState([]);
  const [employeeDesignations, setEmployeeDesignations] = useState([]);
  const requestedMasterDataKey = searchParams.get("master") || "countries";
  const masterDataKey = Object.prototype.hasOwnProperty.call(masterDataCatalogs, requestedMasterDataKey) ? requestedMasterDataKey : "countries";
  const [masterDataRows, setMasterDataRows] = useState([]);
  const [masterDataCurrencies, setMasterDataCurrencies] = useState([]);
  const [masterDataLoading, setMasterDataLoading] = useState(false);
  const [masterDataError, setMasterDataError] = useState("");
  const [masterDataRefresh, setMasterDataRefresh] = useState(0);
  const [masterDataSaving, setMasterDataSaving] = useState(false);
  const [masterDataEditingKey, setMasterDataEditingKey] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [form, setForm] = useState({});
  const [toast, setToast] = useState("");
  const personName = profile?.full_name || "Administrator";
  const roleLabel = (profile?.role_code || "super_admin").replaceAll("_", " ");
  const currentConfig = pageConfig[active];
  const employeeLoginProfile = selectedEmployee
    ? (Array.isArray(selectedEmployee.login_profile) ? selectedEmployee.login_profile[0] : selectedEmployee.login_profile)
    : null;

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  useEffect(() => {
    if (active !== "companies") return undefined;
    let current = true;
    setCompaniesLoading(true);
    setCompaniesLoadError("");
    const loadCompanies = async () => {
      const [{ data: companyData, error: companyError }, { data: countryData, error: countryError }] = await Promise.all([
        supabase.from("companies").select("id,name,slug,registration_no,country_iso2,status,country:countries!companies_country_iso2_fkey(name)").order("name", { ascending: true }),
        supabase.from("countries").select("iso2,name").eq("is_active", true).order("sort_order", { ascending: true }).order("name", { ascending: true }),
      ]);
      if (!current) return;
      if (countryError) {
        setCompanyCountries([]);
        setCompaniesLoadError("Could not load countries: " + countryError.message);
      } else {
        setCompanyCountries(countryData || []);
        setCompaniesLoadError("");
      }
      if (companyError) {
        setRows(existing => ({ ...existing, companies: [] }));
        setCompaniesLoadError(currentError => currentError ? currentError + " Company records: " + companyError.message : "Could not load companies: " + companyError.message);
      } else {
        setRows(existing => ({ ...existing, companies: (companyData || []).map(company => ({ id: company.id, name: company.name, registrationNo: company.registration_no || "—", country: company.country?.name || "—", status: company.status })) }));
      }
      setCompaniesLoading(false);
    };
    loadCompanies();
    return () => { current = false; };
  }, [active, companyRefresh]);
  useEffect(() => {
    if (active !== "branches") return undefined;
    let current = true;
    setBranchesLoading(true);
    setBranchLoadError("");

    const loadBranches = async () => {
      const [
        { data, error },
        { data: companies, error: companyError },
        { data: countries, error: countryError },
      ] = await Promise.all([
        supabase
          .from("branches")
          .select("id,branch_code,country_code,country_iso2,name,city,state,pincode,country,address,status,is_head_office,company:companies(name),assigned_profiles:user_profiles!user_profiles_branch_id_fkey(full_name,role_code)")
          .order("is_head_office", { ascending: false })
          .order("name", { ascending: true }),
        supabase
          .from("companies")
          .select("id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("countries")
          .select("iso2,name,phone_code")
          .eq("is_active", true)
          .order("name", { ascending: true }),
      ]);

      if (!current) return;
      if (error || companyError || countryError) {
        setRows(existing => ({ ...existing, branches: [] }));
        setBranchCompanies([]);
        setBranchCountries([]);
        setBranchLoadError(error?.message || companyError?.message || countryError?.message || "Could not load branch, company or country records from Supabase.");
        setBranchesLoading(false);
        return;
      }

      setBranchCompanies(companies || []);
      setBranchCountries(countries || []);
      const branchRows = (data || []).map(branch => ({
        id: branch.id,
        branchCode: branch.branch_code,
        name: branch.name,
        company: branch.company?.name || "—",
        city: branch.city || "—",
        state: branch.state || "—",
        country: branch.country || "—",
        pincode: branch.pincode || "—",
        address: branch.address || "—",
        countryCode: branch.country_code || "—",
        assignedTo: (branch.assigned_profiles || [])
          .map(person => person.full_name + " (" + person.role_code.replaceAll("_", " ") + ")")
          .join(", ") || "—",
        status: branch.status,
      }));
      setRows(existing => ({ ...existing, branches: branchRows }));
      setBranchesLoading(false);
    };

    loadBranches().catch(() => {
      if (!current) return;
      setBranchLoadError("Could not load branches from Supabase.");
      setBranchesLoading(false);
    });

    return () => { current = false; };
  }, [active, branchRefresh]);

  useEffect(() => {
    if (active !== "employees") return undefined;
    let current = true;
    setEmployeesLoading(true);
    setEmployeeLoadError("");

    const loadEmployees = async () => {
      const [
        { data, error },
        { data: companies, error: companyError },
        { data: branches, error: branchError },
        { data: departments, error: departmentError },
        { data: countries, error: countryError },
        { data: employeeTypes, error: employeeTypeError },
        { data: shifts, error: shiftError },
        { data: educationLevels, error: educationError },
        { data: maritalStatuses, error: maritalError },
        { data: designations, error: designationError },
        { data: currencies, error: currencyError },
        { data: frequencies, error: frequencyError },
      ] = await Promise.all([
        supabase
          .from("employees")
          .select("id,employee_code,full_name,company_id,branch_id,department_id,designation_id,status,country_iso2,employee_type_code,work_shift_code,education_level_code,marital_status_code,email,phone,job_title,joining_date,compensation_amount,compensation_currency,compensation_frequency,created_at,company:companies(name),branch:branches(name),department:departments(name),country:countries!employees_country_iso2_fkey(name),employee_type:employee_types!employees_employee_type_code_fkey(name),work_shift:work_shifts!employees_work_shift_code_fkey(name),education_level:education_levels!employees_education_level_code_fkey(name),marital_status:marital_statuses!employees_marital_status_code_fkey(name),login_profile:user_profiles!user_profiles_employee_id_fkey(id,user_id,must_change_password,is_active),designation:designations!employees_designation_id_fkey(name,category)")
          .order("created_at", { ascending: false }),
        supabase
          .from("companies")
          .select("id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("branches")
          .select("id,company_id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("departments")
          .select("id,company_id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase.from("countries").select("iso2,name,phone_code").eq("is_active", true).order("name", { ascending: true }),
        supabase.from("employee_types").select("code,name").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("work_shifts").select("code,name").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("education_levels").select("code,name").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("marital_statuses").select("code,name").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("designations").select("id,category,name").eq("is_active", true).order("category").order("name"),
        supabase.from("currencies").select("code,name,symbol").eq("is_active", true).order("sort_order").order("name"),
        supabase.from("compensation_frequencies").select("code,name").eq("is_active", true).order("sort_order"),
      ]);

      if (!current) return;
      if (companyError || branchError || departmentError) {
        setEmployeeLoadError(companyError?.message || branchError?.message || departmentError?.message || "Could not load company, branch or department options.");
        setEmployeeCompanies(companies || []);
        setEmployeeBranches(branches || []);
        setEmployeeDepartments(departments || []);
      } else {
        setEmployeeCompanies(companies || []);
        setEmployeeBranches(branches || []);
        setEmployeeDepartments(departments || []);
      }
      if (error) {
        setRows(existing => ({ ...existing, employees: [] }));
        setEmployeeLoadError(error.message || "Could not load employee records.");
      }

      setEmployeeCompanies(companies || []);
      setEmployeeBranches(branches || []);
      setEmployeeDepartments(departments || []);
      setEmployeeCountries(countries || []);
      setEmployeeTypes(employeeTypes || []);
      setEmployeeShifts(shifts || []);
      setEmployeeEducationLevels(educationLevels || []);
      setEmployeeMaritalStatuses(maritalStatuses || []);
      setEmployeeDesignations(designationError ? [] : (designations || []));
      setEmployeeCurrencies(currencyError ? [] : (currencies || []));
      setEmployeeFrequencies(frequencyError ? [] : (frequencies || []));
      const optionErrors = [countryError, employeeTypeError, shiftError, educationError, maritalError, designationError, currencyError, frequencyError].filter(Boolean);
      if (optionErrors.length) setEmployeeLoadError("Some dropdown options could not load: " + optionErrors.map(item => item.message).join("; "));
      setRows(existing => ({
        ...existing,
        employees: (data || []).map(employee => ({
          id: employee.id,
          name: employee.full_name,
          employeeId: employee.employee_code,
          department: employee.department?.name || "—",
          employeeType: employee.employee_type?.name || "—",
          workShift: employee.work_shift?.name || "—",
          country: employee.country?.name || "—",
          educationLevel: employee.education_level?.name || "—",
          maritalStatus: employee.marital_status?.name || "—",
          company: employee.company?.name || "—",
          branch: employee.branch?.name || "—",
          status: employee.status,
          email: employee.email || "—",
          jobTitle: employee.designation?.name || employee.job_title || "—",
          salary: [employee.compensation_currency, employee.compensation_amount, employee.compensation_frequency].filter(value => value !== null && value !== undefined && value !== "").join(" / ") || "—",
          employeeRecord: employee,
        })),
      }));
      setEmployeesLoading(false);
    };

    loadEmployees().catch(error => {
      if (!current) return;
      setEmployeeLoadError(error?.message || "Could not load employee records from Supabase.");
      setEmployeesLoading(false);
    });

    return () => { current = false; };
  }, [active, employeeRefresh, masterDataRefresh]);

  useEffect(() => {
    if (active !== "jobs") return undefined;
    let current = true;
    setJobsLoading(true);
    setJobLoadError("");

    const loadJobs = async () => {
      const [
        { data, error },
        { data: companies, error: companyError },
        { data: departments, error: departmentError },
        { data: employmentTypes, error: employmentTypeError },
        { data: workArrangements, error: workArrangementError },
        { data: categories, error: categoryError },
        { data: currencies, error: currencyError },
      ] = await Promise.all([
        supabase
          .from("jobs")
          .select("id,title,description,requirements,location,employment_type,workplace_type,job_category_code,openings,application_deadline,applicant_count,status,created_at,company:companies(name),department:departments(name),employment_option:employment_types!jobs_employment_type_fkey(label),work_arrangement:work_arrangements!jobs_workplace_type_fkey(label),job_category:job_categories!jobs_job_category_code_fkey(name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("companies")
          .select("id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("departments")
          .select("id,company_id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("employment_types")
          .select("code,label,description,sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("label", { ascending: true }),
        supabase
          .from("work_arrangements")
          .select("code,label,description,sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("label", { ascending: true }),
        supabase.from("job_categories").select("code,name").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("currencies").select("code,name,symbol").eq("is_active", true).order("name", { ascending: true }),
      ]);

      if (!current) return;
      if (error || companyError || departmentError || employmentTypeError || workArrangementError || categoryError || currencyError) {
        setRows(existing => ({ ...existing, jobs: [] }));
        setJobCompanies([]);
        setJobDepartments([]);
        setJobEmploymentTypes([]);
        setJobWorkArrangements([]);
        setJobCategories([]);
        setJobCurrencies([]);
        setJobLoadError(error?.message || companyError?.message || departmentError?.message || employmentTypeError?.message || workArrangementError?.message || categoryError?.message || currencyError?.message || "Could not load job listings and classification options.");
        setJobsLoading(false);
        return;
      }

      setJobCompanies(companies || []);
      setJobDepartments(departments || []);
      setJobEmploymentTypes(employmentTypes || []);
      setJobWorkArrangements(workArrangements || []);
      setJobCategories(categories || []);
      setJobCurrencies(currencies || []);
      setRows(existing => ({
        ...existing,
        jobs: (data || []).map(job => ({
          id: job.id,
          title: job.title,
          department: job.department?.name || "—",
          jobCategory: job.job_category?.name || "—",
          company: job.company?.name || "—",
          employmentType: job.employment_option?.label || job.employment_type,
          workArrangement: job.work_arrangement?.label || job.workplace_type,
          applicants: job.applicant_count ?? 0,
          location: job.location,
          status: job.status,
        })),
      }));
      setJobsLoading(false);
    };

    loadJobs().catch(error => {
      if (!current) return;
      setJobLoadError(error?.message || "Could not load job listings from Supabase.");
      setJobsLoading(false);
    });

    return () => { current = false; };
  }, [active, jobRefresh]);

  useEffect(() => {
    if (active !== "applicants") return undefined;
    let current = true;
    setApplicantsLoading(true);
    setApplicantsLoadError("");

    const loadApplicants = async () => {
      let applicationsQuery = supabase
        .from("job_applications")
        .select("id,job_id,full_name,email,phone,cv_path,cv_file_name,cv_content_type,cv_size_bytes,status,internal_notes,created_at,reviewed_at,status_email_status,status_email_for,status_email_sent_at,status_email_last_error,job:jobs!job_applications_job_id_fkey(title,company_id,company:companies(name))");

      if (selectedApplicantJobId) applicationsQuery = applicationsQuery.eq("job_id", selectedApplicantJobId);

      const [
        { data, error },
        { data: jobOptions, error: jobOptionsError },
      ] = await Promise.all([
        applicationsQuery.order("created_at", { ascending: false }),
        supabase.from("jobs").select("id,title,company:companies(name)").order("created_at", { ascending: false }),
      ]);

      if (!current) return;
      if (error || jobOptionsError) {
        console.error("Unable to load applicants:", error || jobOptionsError);
        setRows(existing => ({ ...existing, applicants: [] }));
        setApplicantJobs([]);
        setApplicantsLoadError(error?.message || jobOptionsError?.message || "Could not load submitted applications.");
        setApplicantsLoading(false);
        return;
      }

      setApplicantJobs(jobOptions || []);
      setRows(existing => ({
        ...existing,
        applicants: (data || []).map(application => ({
          id: application.id,
          jobId: application.job_id,
          name: application.full_name,
          position: application.job?.title || "—",
          email: application.email,
          phone: application.phone,
          company: application.job?.company?.name || "—",
          applied: new Date(application.created_at).toLocaleString(),
          status: application.status,
          emailStatus: application.status_email_status || "not_sent",
          emailError: application.status_email_last_error || "",
        })),
      }));
      setApplicantsLoading(false);
    };

    loadApplicants().catch(error => {
      if (!current) return;
      setApplicantsLoadError(error?.message || "Could not load submitted applications.");
      setApplicantsLoading(false);
    });

    return () => { current = false; };
  }, [active, applicantsRefresh, selectedApplicantJobId]);

  useEffect(() => {
    if (active !== "departments") return undefined;
    let current = true;
    setDepartmentsLoading(true);
    setDepartmentLoadError("");

    const loadDepartments = async () => {
      const [
        { data, error },
        { data: companies, error: companyError },
        { data: heads, error: headError },
        { data: employeeRows, error: employeeError },
      ] = await Promise.all([
        supabase
          .from("departments")
          .select("id,company_id,name,description,head_profile_id,status,created_at,company:companies(name),head:user_profiles!departments_head_profile_id_fkey(full_name)")
          .order("name", { ascending: true }),
        supabase
          .from("companies")
          .select("id,name")
          .eq("status", "active")
          .order("name", { ascending: true }),
        supabase
          .from("user_profiles")
          .select("id,full_name,role_code,company_id")
          .eq("is_active", true)
          .order("full_name", { ascending: true }),
        supabase
          .from("employees")
          .select("department_id")
          .not("department_id", "is", null),
      ]);

      if (!current) return;
      if (error || companyError || headError) {
        setRows(existing => ({ ...existing, departments: [] }));
        setDepartmentCompanies([]);
        setDepartmentHeads([]);
        setDepartmentLoadError(error?.message || companyError?.message || headError?.message || "Could not load department records.");
        setDepartmentsLoading(false);
        return;
      }

      const memberCounts = (employeeRows || []).reduce((counts, employee) => {
        if (employee.department_id) {
          counts[employee.department_id] = (counts[employee.department_id] || 0) + 1;
        }
        return counts;
      }, {});

      setDepartmentCompanies(companies || []);
      setDepartmentHeads(heads || []);
      setRows(existing => ({
        ...existing,
        departments: (data || []).map(department => ({
          id: department.id,
          name: department.name,
          company: department.company?.name || "—",
          head: department.head?.full_name || "—",
          members: employeeError ? "—" : (memberCounts[department.id] || 0),
          status: department.status,
        })),
      }));
      setDepartmentsLoading(false);
    };

    loadDepartments().catch(error => {
      if (!current) return;
      setDepartmentLoadError(error?.message || "Could not load departments from Supabase.");
      setDepartmentsLoading(false);
    });

    return () => { current = false; };
  }, [active, departmentRefresh]);

  useEffect(() => {
    if (active !== "master_data" || profile?.role_code !== "super_admin") return undefined;
    let current = true;
    const config = masterDataCatalogs[masterDataKey];
    if (!config) return undefined;
    setMasterDataLoading(true);
    setMasterDataError("");

    const loadMasterData = async () => {
      let query = supabase.from(config.table).select(config.select || "*").eq("is_active", true);
      if (config.orderBy) query = query.order(config.orderBy, { ascending: true });
      if (config.key !== config.orderBy) query = query.order(config.key, { ascending: true });
      const [{ data, error }, { data: currencies, error: currencyError }] = await Promise.all([
        query,
        masterDataKey === "countries" ? supabase.from("currencies").select("code,name,symbol").eq("is_active", true).order("name", { ascending: true }) : Promise.resolve({ data: [], error: null }),
      ]);

      if (!current) return;
      if (error || currencyError) {
        setMasterDataRows([]);
        setMasterDataCurrencies(currencies || []);
        setMasterDataError(error?.message || currencyError?.message || "Could not load master data.");
        setMasterDataLoading(false);
        return;
      }

      setMasterDataRows(data || []);
      setMasterDataCurrencies(currencies || []);
      setMasterDataLoading(false);
    };

    loadMasterData().catch(error => {
      if (!current) return;
      setMasterDataError(error?.message || "Could not load master data from Supabase.");
      setMasterDataLoading(false);
    });

    return () => { current = false; };
  }, [active, masterDataKey, masterDataRefresh, profile?.role_code]);

  const filteredRows = useMemo(() => {
    const list = rows[active] || [];
    if (!search.trim()) return list;
    const query = search.trim().toLowerCase();
    return list.filter(row => Object.values(row).some(value => String(value).toLowerCase().includes(query)));
  }, [active, rows, search]);

  useEffect(() => {
    if (!["employees", "master_data"].includes(active)) return undefined;
    let current = true;
    supabase.from("designations").select("id,category,name,is_active").eq("is_active", true).order("category").order("name")
      .then(({data,error}) => {
        if (!current) return;
        if (error) setToast(error.message);
        else setEmployeeDesignations(data || []);
      });
    return () => { current = false; };
  }, [active, masterDataRefresh]);

  const masterDataFilteredRows = useMemo(() => {
    if (!search.trim()) return masterDataRows;
    const query = search.trim().toLowerCase();
    return masterDataRows.filter(row => Object.values(row).some(value => {
      if (value && typeof value === "object") return Object.values(value).some(nested => String(nested).toLowerCase().includes(query));
      return String(value ?? "").toLowerCase().includes(query);
    }));
  }, [masterDataRows, search]);

  const removeMasterDataRecord = async row => {
    const config = masterDataCatalogs[masterDataKey];
    if (!config || profile?.role_code !== "super_admin" || !row?.[config.key]) return;
    if (!window.confirm("Deactivate this " + config.label.toLowerCase().replace(/s$/, "") + "? It will no longer appear in active dropdowns, and existing records will be retained.")) return;
    setMasterDataSaving(true);
    try {
      const { data, error } = await supabase.from(config.table).update({ is_active: false }).eq(config.key, row[config.key]).select(config.key).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("No record was changed. Check your permissions.");
      setMasterDataRows(current => current.map(item => item[config.key] === row[config.key] ? {...item,is_active:false} : item).filter(item => item[config.key] !== row[config.key]));
      setMasterDataRefresh(value => value + 1);
      setToast(config.label + " record deactivated.");
      window.setTimeout(() => setToast(""), 4000);
    } catch (error) {
      setToast(error?.message || "Could not deactivate record.");
    } finally {
      setMasterDataSaving(false);
    }
  };

  const openMasterDataEdit = row => {
    const config = masterDataCatalogs[masterDataKey];
    setMasterDataEditingKey(row[config.key]);
    setForm(Object.fromEntries(config.fields.map(field => [field.key, row[field.key] ?? (field.defaultValue ?? "")])));
    setModalOpen(true);
  };

  const choosePage = (id, options = {}) => {
    const params = new URLSearchParams(searchParams);
    if (id === "overview") params.delete("section");
    else params.set("section", id);
    params.delete("page");
    if (id === "applicants" && options.jobId) params.set("job", options.jobId);
    else if (id !== "applicants") params.delete("job");
    if (id === "master_data" && !params.has("master")) params.set("master", "countries");
    else if (id !== "master_data") params.delete("master");
    setSearchParams(params);
    setSearch("");
    setSidebarOpen(false);
    setNotificationsOpen(false);
  };

  const setPageInUrl = page => {
    const params = new URLSearchParams(searchParams);
    if (page <= 1) params.delete("page");
    else params.set("page", String(page));
    setSearchParams(params);
  };

  const pageSize = 10;
  const requestedPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const renderPagination = totalRows => {
    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    const page = Math.min(requestedPage, totalPages);
    if (totalPages <= 1) return null;
    const visiblePages = Array.from({ length: totalPages }, (_, index) => index + 1);
    return (
      <nav className="ca-pagination" aria-label={currentConfig?.title + " pagination"}>
        <button type="button" disabled={page <= 1} onClick={() => setPageInUrl(page - 1)}>Previous</button>
        <div>{visiblePages.map(number => (
          <button type="button" key={number} className={number === page ? "active" : ""} aria-current={number === page ? "page" : undefined} onClick={() => setPageInUrl(number)}>{number}</button>
        ))}</div>
        <button type="button" disabled={page >= totalPages} onClick={() => setPageInUrl(page + 1)}>Next</button>
        <span>Page {page} of {totalPages}</span>
      </nav>
    );
  };

  const pageRows = list => {
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    const page = Math.min(requestedPage, totalPages);
    return list.slice((page - 1) * pageSize, page * pageSize);
  };

  const confirmSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setToast("Sign out failed. Please try again.");
      setSignOutOpen(false);
      return;
    }
    window.location.assign("/admin/sign-in");
  };

  const openCreate = (id = active) => {
    if (id !== active) choosePage(id);
    if (id === "master_data") {
      setMasterDataEditingKey(null);
      const config = masterDataCatalogs[masterDataKey];
      setForm(Object.fromEntries(config.fields.filter(field => field.defaultValue !== undefined).map(field => [field.key, field.defaultValue])));
      setModalOpen(true);
      setSidebarOpen(false);
      return;
    }
    if (id === "employees") setEmployeeEditingId(null);
    setForm(
      id === "companies"
        ? {}
        : id === "branches"
          ? { company_id: profile?.company_id || "" }
        : id === "employees"
          ? { company_id: profile?.company_id || "", status: "active", compensation_frequency: "" }
          : id === "jobs"
            ? { company_id: profile?.company_id || "", status: "draft", openings: "1", employment_type: jobEmploymentTypes[0]?.code || "", workplace_type: jobWorkArrangements[0]?.code || "", job_category_code: "" }
            : id === "departments"
              ? { company_id: profile?.company_id || "", status: "active" }
              : {}
    );
    setModalOpen(true);
    setSidebarOpen(false);
  };

  const submitRecord = async event => {
    event.preventDefault();

    if (active === "master_data") {
      const config = masterDataCatalogs[masterDataKey];
      if (!config || profile?.role_code !== "super_admin") {
        setToast("Only a Super Admin can manage master data.");
        return;
      }

      const payload = {};
      for (const field of config.fields) {
        if (masterDataEditingKey !== null && field.key === config.key) continue;
        let value = form[field.key];
        if (field.type === "checkbox") value = Boolean(value);
        else if (field.type === "number") value = value === "" || value == null ? (field.defaultValue ?? null) : Number(value);
        else if (typeof value === "string") value = value.trim() || null;
        if (field.uppercase && typeof value === "string") value = value.toUpperCase();
        if (field.key === config.key && config.key === "code" && typeof value === "string") {
          value = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
        }
        if (field.required && (value === null || value === undefined || value === "")) {
          setToast("Complete the required field: " + field.label + ".");
          return;
        }
        if (value !== undefined) payload[field.key] = value;
      }

      if (config.key === "code" && !/^[a-z][a-z0-9_]{1,49}$/.test(String(payload[config.key] || "")) && masterDataEditingKey === null) {
        setToast("Use a lowercase code with letters, numbers and underscores.");
        return;
      }
      if (config.key === "iso2" && !/^[A-Z]{2}$/.test(String(form.iso2 || "").toUpperCase())) {
        setToast("Enter a valid two-letter ISO country code.");
        return;
      }
      if (config.key === "code" && masterDataKey === "currencies" && !/^[A-Z]{3}$/.test(String(form.code || "").toUpperCase())) {
        setToast("Enter a valid three-letter ISO currency code.");
        return;
      }

      setMasterDataSaving(true);
      try {
        let result;
        if (masterDataEditingKey !== null) {
          result = await supabase
            .from(config.table)
            .update(payload)
            .eq(config.key, masterDataEditingKey)
            .select(config.key)
            .single();
        } else {
          result = await supabase
            .from(config.table)
            .insert(payload)
            .select(config.key)
            .single();
        }
        if (result.error) throw result.error;
        setModalOpen(false);
        setForm({});
        setMasterDataEditingKey(null);
        setMasterDataRefresh(value => value + 1);
        setToast(config.label + " record " + (masterDataEditingKey !== null ? "updated." : "created."));
        window.setTimeout(() => setToast(""), 4500);
      } catch (error) {
        setToast(error?.message || "Could not save master data.");
      } finally {
        setMasterDataSaving(false);
      }
      return;
    }

    if (active === "companies") {
      const name = (form.name || "").trim();
      const registrationNo = (form.registration_no || "").trim();
      const countryIso2 = (form.country_iso2 || "").trim().toUpperCase();
      if (name.length < 2 || name.length > 160 || registrationNo.length < 2 || registrationNo.length > 80 || !companyCountries.some(country => country.iso2 === countryIso2)) { setToast("Enter a valid company name, registration number and country."); return; }
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      setCompanySaving(true);
      try {
        const { data, error } = await supabase.from("companies").insert({ name, slug, registration_no: registrationNo, country_iso2: countryIso2, entity_type: "subsidiary", status: "active" }).select("id,name").single();
        if (error) throw error;
        setModalOpen(false); setForm({}); setCompanyRefresh(value => value + 1);
        setToast("Company created: " + data.name); window.setTimeout(() => setToast(""), 4500);
      } catch (error) { setToast(error?.code === "23505" ? "A company with this name, slug or registration number already exists." : error?.message || "Could not create company."); }
      finally { setCompanySaving(false); }
      return;
    }
    if (active === "branches") {
      const countryCode = (form.country_code || "").trim().toUpperCase();
      if (!form.company_id || !form.name?.trim() || !form.address?.trim() || !form.city?.trim() || !form.state?.trim() || !form.country_iso2 || !form.country?.trim() || !form.pincode?.trim() || !/^[A-Z]{2}$/.test(countryCode)) {
        setToast("Complete the branch name, full address, city, state, country and pincode.");
        return;
      }

      setBranchSaving(true);
      try {
        const { data, error } = await supabase
          .from("branches")
          .insert({
            company_id: form.company_id,
            name: form.name.trim(),
            country: form.country.trim(),
            country_iso2: form.country_iso2,
            country_code: countryCode,
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
            address: form.address.trim(),
            status: "active",
          })
          .select("branch_code")
          .single();

        if (error) throw error;

        setModalOpen(false);
        setForm({});
        setBranchRefresh(value => value + 1);
        setToast("Branch created. ID: " + data.branch_code);
        window.setTimeout(() => setToast(""), 4500);
      } catch (error) {
        setToast(error?.message || "Could not create branch.");
      } finally {
        setBranchSaving(false);
      }
      return;
    }

    if (active === "employees") {
      const fullName = (form.full_name || "").trim();
      if (fullName.length < 2 || fullName.length > 100 || !form.company_id || !form.branch_id || !form.designation_id || !employeeDesignations.some(item => item.id === form.designation_id) || !form.joining_date) {
        setToast("Enter the employee name, designation and joining date, then select a company and branch.");
        return;
      }

      const compensationAmount = form.compensation_amount === "" || form.compensation_amount == null ? null : Number(form.compensation_amount);
      const compensationCurrency = (form.compensation_currency || "").trim().toUpperCase();
      if (compensationAmount === null || !Number.isFinite(compensationAmount) || compensationAmount < 0 || !employeeCurrencies.some(item => item.code === compensationCurrency) || !employeeFrequencies.some(item => item.code === form.compensation_frequency)) {
        setToast("Enter a valid salary, three-letter currency code and salary frequency.");
        return;
      }
      const selectedCompany = employeeCompanies.find(item => item.id === form.company_id);
      const selectedBranch = employeeBranches.find(item => item.id === form.branch_id);
      const selectedDepartment = form.department_id ? employeeDepartments.find(item => item.id === form.department_id) : null;
      if (!selectedCompany || !selectedBranch || selectedBranch.company_id !== selectedCompany.id || (form.department_id && (!selectedDepartment || selectedDepartment.company_id !== selectedCompany.id))) {
        setToast("Choose a branch and department that belong to the selected company.");
        return;
      }
      const activeSelections = [
        [form.country_iso2, employeeCountries, "iso2", "country"],
        [form.employee_type_code, employeeTypes, "code", "employee type"],
        [form.work_shift_code, employeeShifts, "code", "work shift"],
        [form.education_level_code, employeeEducationLevels, "code", "education level"],
        [form.marital_status_code, employeeMaritalStatuses, "code", "marital status"],
      ];
      const invalidSelection = activeSelections.find(([value, options, key]) => value && !options.some(option => option[key] === value));
      if (invalidSelection) {
        setToast("The selected " + invalidSelection[3] + " is no longer active. Refresh the form and select another value.");
        return;
      }
      const payload = {
        full_name: fullName,
        company_id: form.company_id,
        branch_id: form.branch_id,
        department_id: form.department_id || null,
        country_iso2: form.country_iso2 || null,
        employee_type_code: form.employee_type_code || null,
        work_shift_code: form.work_shift_code || null,
        education_level_code: form.education_level_code || null,
        marital_status_code: form.marital_status_code || null,
        email: (form.email || "").trim().toLowerCase() || null,
        phone: (form.phone || "").trim() || null,
        job_title: (form.job_title || "").trim(),
        designation_id: form.designation_id || null,
        joining_date: form.joining_date,
        compensation_amount: compensationAmount,
        compensation_currency: compensationCurrency,
        compensation_frequency: form.compensation_frequency,
        status: form.status || "active",
        updated_at: new Date().toISOString(),
      };

      setEmployeeSaving(true);
      try {
        const query = employeeEditingId
          ? supabase.from("employees").update(payload).eq("id", employeeEditingId)
          : supabase.from("employees").insert(payload);
        const { data, error } = await query.select("id,employee_code").single();
        if (error) throw error;

        setModalOpen(false);
        setForm({});
        setEmployeeEditingId(null);
        setEmployeeRefresh(value => value + 1);
        setToast(employeeEditingId ? "Employee updated: " + data.employee_code : "Employee created. ID: " + data.employee_code);
        window.setTimeout(() => setToast(""), 4500);
      } catch (error) {
        setToast(error?.message || (employeeEditingId ? "Could not update employee." : "Could not create employee."));
      } finally {
        setEmployeeSaving(false);
      }
      return;
    }

    if (active === "jobs") {
      const title = (form.title || "").trim();
      const description = (form.description || "").trim();
      const location = (form.location || "").trim();
      const openings = Number(form.openings || 1);
      const employmentTypeIsActive = jobEmploymentTypes.some(option => option.code === form.employment_type);
      const workArrangementIsActive = jobWorkArrangements.some(option => option.code === form.workplace_type);
      const jobCategoryIsActive = !form.job_category_code || jobCategories.some(option => option.code === form.job_category_code);
      const currencyIsActive = !((form.salary_min !== "" && form.salary_min != null) || (form.salary_max !== "" && form.salary_max != null)) || jobCurrencies.some(option => option.code === (form.currency_code || "").toUpperCase());
      const salaryMin = form.salary_min === "" || form.salary_min == null ? null : Number(form.salary_min);
      const salaryMax = form.salary_max === "" || form.salary_max == null ? null : Number(form.salary_max);
      const hasSalary = salaryMin !== null || salaryMax !== null;
      const currencyCode = hasSalary ? (form.currency_code || "").trim().toUpperCase() : null;

      if (title.length < 3 || title.length > 120 || description.length < 20 || description.length > 10000 || location.length < 2 || location.length > 160 || !form.company_id || !Number.isInteger(openings) || openings < 1 || openings > 1000) {
        setToast("Complete the required job details. The description must contain at least 20 characters.");
        return;
      }
      if (!employmentTypeIsActive || !workArrangementIsActive || !jobCategoryIsActive) {
        setToast("Select active employment type, work arrangement and job category options.");
        return;
      }
      if ((salaryMin !== null && (!Number.isFinite(salaryMin) || salaryMin < 0)) || (salaryMax !== null && (!Number.isFinite(salaryMax) || salaryMax < 0)) || (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin)) {
        setToast("Enter a valid salary range.");
        return;
      }
      if (hasSalary && (!/^[A-Z]{3}$/.test(currencyCode || "") || !currencyIsActive)) {
        setToast("Choose an active currency from the currency list.");
        return;
      }

      setJobSaving(true);
      try {
        const { data, error } = await supabase
          .from("jobs")
          .insert({
            title,
            description,
            requirements: (form.requirements || "").trim() || null,
            company_id: form.company_id,
            department_id: form.department_id || null,
            job_category_code: form.job_category_code || null,
            location,
            employment_type: form.employment_type || "full_time",
            workplace_type: form.workplace_type || "on_site",
            openings,
            salary_min: salaryMin,
            salary_max: salaryMax,
            currency_code: currencyCode,
            application_deadline: form.application_deadline || null,
            status: form.status || "draft",
          })
          .select("id,title,status")
          .single();

        if (error) throw error;

        setModalOpen(false);
        setForm({});
        setJobRefresh(value => value + 1);
        setToast("Job " + (data.status === "open" ? "published" : "saved as draft") + ": " + data.title);
        window.setTimeout(() => setToast(""), 4500);
      } catch (error) {
        setToast(error?.message || "Could not create job listing.");
      } finally {
        setJobSaving(false);
      }
      return;
    }

    if (active === "departments") {
      const name = (form.name || "").trim();
      const description = (form.description || "").trim();
      if (name.length < 2 || name.length > 100 || !form.company_id || description.length > 3000) {
        setToast("Enter a department name, select a company, and keep the description within 3,000 characters.");
        return;
      }

      setDepartmentSaving(true);
      try {
        const { data, error } = await supabase
          .from("departments")
          .insert({
            company_id: form.company_id,
            name,
            description: description || null,
            head_profile_id: form.head_profile_id || null,
            status: form.status || "active",
          })
          .select("id,name")
          .single();

        if (error) throw error;

        setModalOpen(false);
        setForm({});
        setDepartmentRefresh(value => value + 1);
        setToast("Department created: " + data.name);
        window.setTimeout(() => setToast(""), 4500);
      } catch (error) {
        setToast(error?.message || "Could not create department.");
      } finally {
        setDepartmentSaving(false);
      }
      return;
    }

    const fields = modalFields[active] || [];
    if (!fields.length || !form[fields[0][0]]?.trim()) return;
    setModalOpen(false);
    setForm({});
    setToast("Record storage is not connected yet. Nothing was saved.");
    window.setTimeout(() => setToast(""), 3500);
  };

  const createEmployeeLogin = async event => {
    event.preventDefault();
    if (!credentialEmployee) return;
    setCredentialSaving(true);
    setCredentialResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("admin-auth", {
        body: {
          action: "create-employee-credentials",
          employeeId: credentialEmployee.id,
          userId: credentialForm.userId,
          password: credentialForm.password,
        },
      });
      if (error) {
        let message = error.message || "Could not create employee credentials.";
        try { const payload = await error.context?.json?.(); if (payload?.error) message = payload.error; } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Could not create employee credentials.");
      setCredentialResult({ userId: data.userId, employeeName: data.employeeName });
      setEmployeeRefresh(value => value + 1);
    } catch (error) {
      setToast(error?.message || "Could not create employee credentials.");
      window.setTimeout(() => setToast(""), 5000);
    } finally {
      setCredentialSaving(false);
    }
  };

  const openApplicant = async applicantId => {
    setApplicantsLoading(true);
    setApplicantsLoadError("");
    try {
      const [
        { data, error },
        { data: emailLogs, error: emailLogsError },
      ] = await Promise.all([
        supabase
          .from("job_applications")
          .select("id,job_id,full_name,email,phone,cv_path,cv_file_name,cv_content_type,cv_size_bytes,status,internal_notes,employee_id,created_at,reviewed_at,status_email_status,status_email_for,status_email_sent_at,status_email_last_error,job:jobs!job_applications_job_id_fkey(title,company_id,department_id,company:companies(name),department:departments(name))")
          .eq("id", applicantId)
          .maybeSingle(),
        supabase
          .from("job_application_email_logs")
          .select("id,recipient_email,status_value,result,provider_message_id,error_message,created_at,sent_at")
          .eq("application_id", applicantId)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

      if (error) throw error;
      if (!data) throw new Error("This application could not be found or is outside your access scope.");
      if (emailLogsError) console.warn("Could not load applicant email history:", emailLogsError);
      setSelectedApplicant({ ...data, persistedStatus: data.status, emailLogs: emailLogs || [] });
    } catch (error) {
      const message = error?.message || "Could not load applicant details.";
      setApplicantsLoadError(message);
      setToast(message);
    } finally {
      setApplicantsLoading(false);
    }
  };

  const downloadApplicantCv = async () => {
    if (!selectedApplicant?.cv_path) return;
    setApplicantCvLoading(true);
    try {
      const { data, error } = await supabase
        .storage
        .from("job-application-cvs")
        .createSignedUrl(selectedApplicant.cv_path, 60, { download: selectedApplicant.cv_file_name || true });
      if (error) throw error;
      const link = document.createElement("a");
      link.href = data.signedUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = selectedApplicant.cv_file_name || "applicant-cv";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      setToast(error?.message || "Could not create a secure CV download link.");
    } finally {
      setApplicantCvLoading(false);
    }
  };

  const saveApplicantReview = async () => {
    if (!selectedApplicant?.id) return;
    setApplicantSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("update-job-application-status", {
        body: {
          action: "update",
          applicationId: selectedApplicant.id,
          status: selectedApplicant.status,
          internalNotes: selectedApplicant.internal_notes?.trim() || "",
        },
      });

      if (error) {
        let message = error.message || "Could not save applicant review.";
        try {
          const payload = await error.context?.json?.();
          if (payload?.error) message = payload.error;
        } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Could not save applicant review.");

      const [{ data: refreshed }, { data: emailLogs }] = await Promise.all([
        supabase.from("job_applications")
          .select("id,status,internal_notes,status_email_status,status_email_for,status_email_sent_at,status_email_last_error,status_email_resend_id,reviewed_at")
          .eq("id", selectedApplicant.id).single(),
        supabase.from("job_application_email_logs")
          .select("id,recipient_email,status_value,result,provider_message_id,error_message,created_at,sent_at")
          .eq("application_id", selectedApplicant.id).order("created_at", { ascending: false }).limit(10),
      ]);

      if (refreshed) setSelectedApplicant(current => ({ ...current, ...refreshed, persistedStatus: refreshed.status, emailLogs: emailLogs || [] }));
      setApplicantsRefresh(value => value + 1);
      setToast(data.emailSent === true
        ? "Applicant review saved and status update email sent."
        : data.emailSent === false
          ? "Applicant review saved, but the email could not be sent. You can retry it below."
          : "Applicant review saved. No status change, so no email was sent.");
      window.setTimeout(() => setToast(""), 5500);
    } catch (error) {
      setToast(error?.message || "Could not save applicant review.");
    } finally {
      setApplicantSaving(false);
    }
  };

  const retryApplicantStatusEmail = async () => {
    if (!selectedApplicant?.id) return;
    setApplicantEmailRetrying(true);
    try {
      const { data, error } = await supabase.functions.invoke("update-job-application-status", {
        body: { action: "resend", applicationId: selectedApplicant.id },
      });
      if (error) {
        let message = error.message || "Could not resend the applicant email.";
        try {
          const payload = await error.context?.json?.();
          if (payload?.error) message = payload.error;
        } catch {}
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || "Could not resend the applicant email.");

      const [{ data: refreshed }, { data: emailLogs }] = await Promise.all([
        supabase.from("job_applications")
          .select("status_email_status,status_email_for,status_email_sent_at,status_email_last_error,status_email_resend_id")
          .eq("id", selectedApplicant.id).single(),
        supabase.from("job_application_email_logs")
          .select("id,recipient_email,status_value,result,provider_message_id,error_message,created_at,sent_at")
          .eq("application_id", selectedApplicant.id).order("created_at", { ascending: false }).limit(10),
      ]);
      if (refreshed) setSelectedApplicant(current => ({ ...current, ...refreshed, emailLogs: emailLogs || [] }));
      setToast(data.emailSent ? "Status update email sent successfully." : "Email could not be sent: " + (data.emailError || "Check Resend configuration."));
    } catch (error) {
      setToast(error?.message || "Could not resend the applicant email.");
    } finally {
      setApplicantEmailRetrying(false);
    }
  };

  const exportRows = () => {
    const columns = currentConfig?.columns || [];
    const exportSource = active === "master_data" ? masterDataFilteredRows : filteredRows;
    const exportColumns = active === "applicants" ? [["name","Applicant"],["position","Position"],["email","Email"],["phone","Contact number"],["applied","Applied"],["status","Status"]] : columns;
    const data = [exportColumns.map(([, label]) => label), ...exportSource.map(row => exportColumns.map(([key]) => row[key] ?? ""))];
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
            {group.items.filter(item => (item.id !== "master_data" || profile?.role_code === "super_admin") && (item.id !== "attendance" || ["super_admin","company_admin","hr_manager"].includes(profile?.role_code)) && (item.id !== "payroll" || ["super_admin","company_admin","hr_manager","finance_manager"].includes(profile?.role_code))).map(item => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" className={"ca-nav-link " + (active === item.id ? "active" : "")} onClick={() => choosePage(item.id)} aria-current={active === item.id ? "page" : undefined}>
                  <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>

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
          <button type="button" className="ca-user-logout" onClick={() => setSignOutOpen(true)} aria-label="Sign out"><LogOut size={16}/></button>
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
            
          </div>
          <div className="ca-topbar-right">
            <span className="ca-environment"><i/> Administration</span>
            <div className="ca-topbar-separator"/>
            <div className="ca-notification-wrap">
              <button type="button" className={"ca-icon-button " + (notificationsOpen ? "active" : "")} aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}><Bell size={18}/></button>
              {notificationsOpen && <div className="ca-notification-popover"><b>Notifications</b><p>No notifications.</p></div>}
            </div>
            <div className="ca-topbar-user">
              <span className="ca-avatar">{getInitials(personName)}</span>
              <span><b>{personName}</b><small>{roleLabel}</small></span>
            </div>
            <button type="button" className="ca-top-signout" onClick={() => setSignOutOpen(true)}><LogOut size={16}/><span>Sign out</span></button>
          </div>
        </header>

        <main className="ca-content">
          {active === "overview" ? (
            <>
              <section className="ca-metrics" aria-label="Organisation summary">
                <article className="ca-metric"><div><span>Total users</span><Users size={19}/></div><strong>—</strong></article>
                <article className="ca-metric"><div><span>Active employees</span><UserRound size={19}/></div><strong>—</strong></article>
                <article className="ca-metric"><div><span>Open positions</span><BriefcaseBusiness size={19}/></div><strong>—</strong></article>
                <article className="ca-metric"><div><span>Interviews scheduled</span><CalendarDays size={19}/></div><strong>—</strong></article>
              </section>

              <section className="ca-overview-row">
                <article className="ca-card ca-hiring-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">RECRUITMENT</span><h2>Hiring activity</h2></div><button type="button" className="ca-text-link" onClick={() => choosePage("jobs")}>View vacancies <ArrowUpRight size={14}/></button></div><div className="ca-empty-widget">No recruitment data available.</div></article>

                <article className="ca-card ca-pipeline-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">TALENT PIPELINE</span><h2>Candidate stages</h2></div><button type="button" className="ca-square-action" aria-label="View applicants" onClick={() => choosePage("applicants")}><ArrowUpRight size={16}/></button></div><div className="ca-empty-widget">No candidate records available.</div></article>
              </section>

              <section className="ca-overview-row ca-overview-row-bottom">
                <article className="ca-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">UPCOMING</span><h2>Next interviews</h2></div><button type="button" className="ca-text-link" onClick={() => choosePage("interviews")}>View calendar <ArrowUpRight size={14}/></button></div><div className="ca-empty-widget">No interviews scheduled.</div></article>
                <article className="ca-card ca-payroll-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">FINANCE</span><h2>Payroll summary</h2></div><button type="button" className="ca-square-action" aria-label="Open payroll" onClick={() => choosePage("payroll")}><ArrowUpRight size={16}/></button></div><div className="ca-empty-widget">No payroll records available.</div></article>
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

              {active === "hr_policies" && !["super_admin","company_admin","hr_manager"].includes(profile?.role_code) ? (
                <section className="ca-card"><h2>Access restricted</h2><p>Your account does not have permission to manage HR policies or holidays.</p></section>
              ) : active === "hr_policies" ? (
                <AdminHRSettings profile={profile}/>
              ) : active === "attendance" && !["super_admin","company_admin","hr_manager"].includes(profile?.role_code) ? (
                <section className="ca-card"><h2>Access restricted</h2><p>Your account does not have permission to review attendance or leave requests.</p></section>
              ) : active === "attendance" ? (
                <AdminAttendanceLeave profile={profile}/>
              ) : active === "payroll" && !["super_admin","company_admin","hr_manager","finance_manager"].includes(profile?.role_code) ? (
                <section className="ca-card"><h2>Access restricted</h2><p>Your account does not have permission to view salary estimates.</p></section>
              ) : active === "payroll" ? (
                <AdminPayrollPanel profile={profile}/>
              ) : active === "applicants" ? (
                <section className="ca-table-card">
                  <div className="ca-table-toolbar">
                    <div className="ca-table-context">
                      <b>{selectedApplicantJobId ? ((applicantJobs.find(job => job.id === selectedApplicantJobId)?.title) || "Selected vacancy") + " applicants" : "All submitted applications"}</b>
                      <span>{filteredRows.length} applicants</span>
                    </div>
                    <div className="ca-table-tools ca-applicant-toolbar">
                      <select className="ca-filter-button ca-applicant-job-filter" aria-label="Filter applicants by vacancy" value={selectedApplicantJobId} onChange={event => {
                        const params = new URLSearchParams(searchParams);
                        if (event.target.value) params.set("job", event.target.value);
                        else params.delete("job");
                        params.delete("page");
                        setSearchParams(params);
                      }}>
                        <option value="">All vacancies</option>
                        {applicantJobs.map(job => <option key={job.id} value={job.id}>{job.title} · {job.company?.name || "BEAUZEAD"}</option>)}
                      </select>
                      <button type="button" className="ca-filter-button" onClick={exportRows}><Download size={15}/> Export</button>
                      <label className="ca-search"><Search size={16}/><input value={search} onChange={event => {setSearch(event.target.value);setPageInUrl(1);}} placeholder="Search applicants, jobs or email"/></label>
                      <button type="button" className="ca-filter-button" onClick={() => {setSearch("");setPageInUrl(1);}}><Filter size={15}/> Clear</button>
                    </div>
                  </div>
                  <div className="ca-table-wrap">
                    <table>
                      <thead><tr><th>Applicant</th><th>Position</th><th>Email</th><th>Contact number</th><th>Applied</th><th>Status</th><th>Email update</th><th>Review</th></tr></thead>
                      <tbody>
                        {pageRows(filteredRows).map(row => (
                          <tr key={row.id}>
                            <td><b className="ca-cell-title">{row.name}</b></td>
                            <td>{row.position}</td>
                            <td>{row.email}</td>
                            <td>{row.phone}</td>
                            <td>{row.applied}</td>
                            <td><StatusTag value={row.status}/></td>
                            <td><StatusTag value={row.emailStatus === "sent" ? "Email sent" : row.emailStatus === "failed" ? "Email failed" : "Not sent"}/></td>
                            <td><button type="button" className="ca-master-edit" onClick={() => openApplicant(row.id)}><Eye size={13}/> View</button></td>
                          </tr>
                        ))}
                        {!filteredRows.length && (
                          <tr><td className="ca-empty" colSpan={8}>
                            {applicantsLoading ? "Loading applicants..." : applicantsLoadError || "No applications have been submitted for this vacancy yet."}
                          </td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {renderPagination(filteredRows.length)}
                  <div className="ca-table-footer">
                    <span>Showing {pageRows(filteredRows).length} of {filteredRows.length} applications</span>
                    <span>CV files are private and require authorised access.</span>
                  </div>
                </section>
              ) : active === "master_data" ? (
                <section className="ca-master-data">
                  <div className="ca-master-intro">
                    <div>
                      <span className="ca-eyebrow">REFERENCE DATA</span>
                      <h1>Master data</h1>
                      <p>Manage shared lists used by employee, recruitment and organisation forms.</p>
                    </div>
                    <button type="button" className="ca-button primary" onClick={() => openCreate("master_data")}><Plus size={16}/>Add new record</button>
                  </div>
                  <div className="ca-master-tabs">
                    {Object.entries(masterDataCatalogs).map(([key,config]) => (
                      <button type="button" key={key} className={masterDataKey === key ? "active" : ""} onClick={() => {const params=new URLSearchParams(searchParams);params.set("master",key);params.delete("page");setSearchParams(params);setSearch("");}}>{config.label}</button>
                    ))}
                    <button type="button" onClick={() => choosePage("departments")}>Departments</button>
                  </div>
                  <section className="ca-table-card">
                    <div className="ca-table-toolbar">
                      <div className="ca-table-context"><b>{masterDataCatalogs[masterDataKey].label}</b><span>{masterDataFilteredRows.length} records</span></div>
                      <div className="ca-table-tools">
                        <label className="ca-search"><Search size={16}/><input value={search} onChange={event => {setSearch(event.target.value);setPageInUrl(1);}} placeholder={"Search "+masterDataCatalogs[masterDataKey].label.toLowerCase()}/></label>
                        <button type="button" className="ca-filter-button" onClick={() => {setSearch("");setPageInUrl(1);}}><Filter size={15}/>Clear</button>
                      </div>
                    </div>
                    <div className="ca-table-wrap">
                      <table>
                        <thead><tr>{masterDataCatalogs[masterDataKey].columns.map(([key,label]) => <th key={key}>{label}</th>)}<th>Actions</th></tr></thead>
                        <tbody>
                          {pageRows(masterDataFilteredRows).map(row => (
                            <tr key={row[masterDataCatalogs[masterDataKey].key]}>
                              {masterDataCatalogs[masterDataKey].columns.map(([key]) => (
                                <td key={key}>
                                  {key === "status" ? <StatusTag value={row.is_active ? "Active" : "Inactive"}/> :
                                   key === "currencyDisplay" ? (row.currency?.code ? row.currency.code+" · "+row.currency.name : row.currency_code || "—") :
                                   ["start_time","end_time"].includes(key) ? (row[key] ? row[key].slice(0,5) : "—") :
                                   key === "symbol" ? <b className="ca-cell-title">{row[key] || "—"}</b> :
                                   ["name","label","code","iso2"].includes(key) ? <b className="ca-cell-title">{row[key] || "—"}</b> :
                                   row[key] || "—"}
                                </td>
                              ))}
                              <td><div className="ca-row-actions"><button type="button" className="ca-master-edit" onClick={() => openMasterDataEdit(row)}><Pencil size={13}/>Edit</button><button type="button" className="ca-master-edit" disabled={masterDataSaving || !row.is_active} onClick={() => removeMasterDataRecord(row)}><X size={13}/>Remove</button></div></td>
                            </tr>
                          ))}
                          {!masterDataFilteredRows.length && <tr><td className="ca-empty" colSpan={masterDataCatalogs[masterDataKey].columns.length+1}>{masterDataLoading ? "Loading master data..." : masterDataError || "No records found."}</td></tr>}
                        </tbody>
                      </table>
                    </div>
                    {renderPagination(masterDataFilteredRows.length)}
                    <div className="ca-table-footer"><span>Showing {pageRows(masterDataFilteredRows).length} of {masterDataFilteredRows.length} records</span><span>Records can be deactivated; referenced codes are retained.</span></div>
                  </section>
                </section>
              ) : active === "settings" ? (
                <section className="ca-settings-grid">
                  <article className="ca-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">GENERAL</span><h2>Organisation preferences</h2></div><Building2 size={20}/></div><label>Organisation name<input placeholder="Enter organisation name"/></label><label>Default timezone<select defaultValue=""><option value="" disabled>Choose timezone</option><option>Europe/London</option><option>Asia/Kolkata</option><option>UTC</option></select></label><label>Default currency<select defaultValue=""><option value="" disabled>Choose currency</option><option>GBP (£)</option><option>INR (₹)</option><option>USD ($)</option></select></label><button type="button" className="ca-button primary" onClick={() => setToast("Settings are preview-only and have not been saved.")}>Save preferences</button></article>
                  <article className="ca-card"><div className="ca-card-heading"><div><span className="ca-eyebrow">SECURITY</span><h2>Access policies</h2></div><ShieldCheck size={20}/></div><div className="ca-setting-line"><span><b>Multi-factor authentication</b><small>Recommended for privileged accounts.</small></span><em>Planned</em></div><div className="ca-setting-line"><span><b>Payroll approval</b><small>Require approval before payroll is finalised.</small></span><em>Planned</em></div><div className="ca-setting-line"><span><b>Session timeout</b><small>Automatic inactive-session expiry.</small></span><b>30 minutes</b></div></article>
                </section>
              ) : active === "reports" ? (
                <section className="ca-report-grid">{[["Workforce overview","Headcount and company distribution",Users],["Recruitment performance","Vacancies, applications and hiring stages",BriefcaseBusiness],["Attendance report","Presence, leave and absence trends",CalendarDays],["Payroll register","Monthly payroll and approvals",Banknote]].map(([name,description,Icon]) => <button type="button" className="ca-report-card" key={name} onClick={() => setToast(name+" report is a preview only.")}><Icon size={22}/><b>{name}</b><span>{description}</span><small>Open report <ArrowUpRight size={14}/></small></button>)}</section>
              ) : (
                <section className="ca-table-card">
                  <div className="ca-table-toolbar"><div className="ca-table-context"><b>{currentConfig.title}</b><span>{filteredRows.length} records</span></div><div className="ca-table-tools"><button type="button" className="ca-filter-button" onClick={exportRows}><Download size={15}/> Export</button>{(modalFields[active] || active === "branches") && <button type="button" className="ca-button primary" onClick={() => openCreate()}><Plus size={16}/>{currentConfig.action}</button>}<label className="ca-search"><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={"Search "+currentConfig.title.toLowerCase()}/></label><button type="button" className="ca-filter-button" onClick={() => setSearch("")}><Filter size={15}/> Clear</button></div></div>
                  <div className="ca-table-wrap"><table><thead><tr>{currentConfig.columns.map(([,label]) => <th key={label}>{label}</th>)}</tr></thead><tbody>
                    {pageRows(filteredRows).map((row,index) => <tr key={row.id || index}>{currentConfig.columns.map(([key]) => <td key={key}>{active === "jobs" && key === "applicants" ? <button type="button" className="ca-applicant-count-link" onClick={() => choosePage("applicants",{jobId:row.id})}><Users size={13}/><b>{row.applicants ?? 0}</b><span>View applicants</span></button> : active === "branches" && key === "actions" ? <button type="button" className="ca-branch-view-button" onClick={() => setSelectedBranch(row)}><Eye size={13}/>View</button> : active === "employees" && key === "actions" ? <div className="ca-row-actions"><button type="button" className="ca-master-edit" onClick={() => setSelectedEmployee(row.employeeRecord)}><Eye size={13}/>View</button><button type="button" className="ca-master-edit" onClick={() => {const employee=row.employeeRecord;setEmployeeEditingId(employee.id);setForm({full_name:employee.full_name||"",company_id:employee.company_id||"",branch_id:employee.branch_id||"",department_id:employee.department_id||"",country_iso2:employee.country_iso2||"",employee_type_code:employee.employee_type_code||"",work_shift_code:employee.work_shift_code||"",education_level_code:employee.education_level_code||"",marital_status_code:employee.marital_status_code||"",email:employee.email||"",phone:employee.phone||"",job_title:employee.job_title||"",designation_id:employee.designation_id||"",joining_date:employee.joining_date||"",compensation_amount:employee.compensation_amount??"",compensation_currency:employee.compensation_currency||"",compensation_frequency:employee.compensation_frequency||"annual",status:employee.status||"active"});setModalOpen(true);}}><Pencil size={13}/>Edit</button></div> : key==="status" || key==="stage" ? <StatusTag value={row[key]}/> : ["name","title","candidate","employee","action"].includes(key) ? <b className="ca-cell-title">{row[key] || "—"}</b> : row[key] || "—"}</td>)}</tr>)}
                    {!filteredRows.length && <tr><td className="ca-empty" colSpan={currentConfig.columns.length}>{active === "companies" && companiesLoading ? "Loading companies..." : active === "companies" && companiesLoadError ? companiesLoadError : active === "branches" && branchesLoading ? "Loading branches..." : active === "branches" && branchLoadError ? branchLoadError : active === "employees" && employeesLoading ? "Loading employees..." : active === "employees" && employeeLoadError ? employeeLoadError : active === "jobs" && jobsLoading ? "Loading job listings..." : active === "jobs" && jobLoadError ? jobLoadError : active === "departments" && departmentsLoading ? "Loading departments..." : active === "departments" && departmentLoadError ? departmentLoadError : "No records available."}</td></tr>}
                  </tbody></table></div>
                  {renderPagination(filteredRows.length)}
                  <div className="ca-table-footer"><span>Showing {pageRows(filteredRows).length} of {filteredRows.length} records</span></div>
                </section>
              )}
            </>
          )}

          <footer className="ca-footer"><span>© {new Date().getFullYear()} BEAUZEAD LTD · Administration</span></footer>
        </main>
      </div>

      {modalOpen && (
        <div className="ca-modal-backdrop" onMouseDown={() => setModalOpen(false)}>
          <section className={"ca-modal " + (active === "jobs" ? "ca-job-modal" : active === "master_data" ? "ca-master-modal" : active === "employees" ? "ca-employee-modal" : "")} role="dialog" aria-modal="true" aria-labelledby="ca-modal-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading"><div><span className="ca-eyebrow">{active === "master_data" ? "REFERENCE DATA" : "NEW RECORD"}</span><h2 id="ca-modal-title">{active === "master_data" ? (masterDataEditingKey !== null ? "Edit " : "Add ") + masterDataCatalogs[masterDataKey].label : active === "employees" && employeeEditingId ? "Edit employee" : pageConfig[active]?.action || "Create record"}</h2><p>{active === "master_data" ? "These values are shared across forms. Deactivate records instead of deleting referenced values." : active === "branches" ? "The database will assign the next Branch ID automatically." : active === "employees" ? employeeEditingId ? "Update the employee record. The Employee ID is protected and cannot be changed." : "The database will generate and assign the Employee ID automatically." : active === "jobs" ? "Create a vacancy with company, department, location and application details." : active === "departments" ? "Create a department and assign it to an active company." : active === "companies" ? "Enter the company registration details and select its registered country." : "Record creation is unavailable until secure database storage is connected."}</p></div><button type="button" onClick={() => setModalOpen(false)} aria-label="Close dialog"><X size={19}/></button></div>
            <form onSubmit={submitRecord}>
              {active === "master_data" ? (
                <div className="ca-branch-fields ca-master-data-fields">
                  {masterDataCatalogs[masterDataKey].fields.map(field => (
                    field.type === "checkbox" ? (
                      <label className="ca-master-checkbox" key={field.key}>
                        <input type="checkbox" checked={Boolean(form[field.key] ?? field.defaultValue ?? false)} onChange={event => setForm(current => ({...current,[field.key]:event.target.checked}))}/>
                        <span>{field.label}</span>
                      </label>
                    ) : (
                      <label key={field.key}>{field.label}
                        {field.type === "select" ? (
                          <select value={form[field.key] || ""} required={field.required} onChange={event => setForm(current => ({...current,[field.key]:event.target.value}))}>
                            <option value="">No default currency</option>
                            {masterDataCurrencies.map(currency => <option key={currency.code} value={currency.code}>{currency.code} · {currency.name} ({currency.symbol})</option>)}
                          </select>
                        ) : field.type === "textarea" ? (
                          <textarea rows="4" maxLength={field.maxLength} value={form[field.key] || ""} onChange={event => setForm(current => ({...current,[field.key]:event.target.value}))} placeholder={"Enter "+field.label.toLowerCase()}/>
                        ) : (
                          <input
                            type={field.type === "number" || field.type === "time" ? field.type : "text"}
                            required={field.required}
                            maxLength={field.maxLength}
                            disabled={masterDataEditingKey !== null && field.key === masterDataCatalogs[masterDataKey].key}
                            value={field.type === "time" ? String(form[field.key] ?? "").slice(0,5) : form[field.key] ?? ""}
                            onChange={event => setForm(current => ({...current,[field.key]:event.target.value}))}
                            placeholder={field.placeholder || ("Enter "+field.label.toLowerCase())}
                          />
                        )}
                      </label>
                    )
                  ))}
                </div>
              ) : active === "branches" ? (
                <>
                  <div className="ca-branch-fields">
                    <label>Company<select required value={form.company_id || ""} onChange={event => setForm(current => ({...current,company_id:event.target.value}))}>
                      <option value="" disabled>Select company</option>
                      {branchCompanies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                    </select></label>
                    <label>Branch name<input required maxLength={100} value={form.name || ""} onChange={event => setForm(current => ({...current,name:event.target.value}))} placeholder="Enter branch name"/></label>
                    <label>Country<select required value={form.country_iso2 || ""} onChange={event => {
                      const selected = branchCountries.find(country => country.iso2 === event.target.value);
                      setForm(current => ({
                        ...current,
                        country_iso2: selected?.iso2 || "",
                        country: selected?.name || "",
                        country_code: selected ? (selected.iso2 === "GB" ? "UK" : selected.iso2) : "",
                      }));
                    }}>
                      <option value="" disabled>Select country</option>
                      {branchCountries.map(country => <option key={country.iso2} value={country.iso2}>{country.name} ({country.iso2}) · {country.phone_code || "No calling code"}</option>)}
                    </select></label>
                     <label>City<input required maxLength={80} value={form.city || ""} onChange={event => setForm(current => ({...current,city:event.target.value}))} placeholder="Enter city"/></label>
                     <label>State<input required maxLength={100} value={form.state || ""} onChange={event => setForm(current => ({...current,state:event.target.value}))} placeholder="Enter state or province"/></label>
                     <label>Pincode / Postal code<input required maxLength={20} value={form.pincode || ""} onChange={event => setForm(current => ({...current,pincode:event.target.value}))} placeholder="Enter postal code"/></label>
                     <label className="ca-branch-address">Full address<input required maxLength={300} value={form.address || ""} onChange={event => setForm(current => ({...current,address:event.target.value}))} placeholder="Building, street, area and locality"/></label>
                  </div>
                  <p className="ca-branch-id-note">Branch ID is generated automatically by the database after creation. No manual ID entry is required.</p>
                </>
              ) : active === "employees" ? (
                <>
                  <div className="ca-branch-fields">
                    <label>Employee name<input required minLength={2} maxLength={100} value={form.full_name || ""} onChange={event => setForm(current => ({...current,full_name:event.target.value}))} placeholder="Enter full name"/></label>
                    <label>Email address<input type="email" maxLength={254} value={form.email || ""} onChange={event => setForm(current => ({...current,email:event.target.value}))} placeholder="employee@company.com"/></label>
                    <label>Phone number<input type="tel" maxLength={40} value={form.phone || ""} onChange={event => setForm(current => ({...current,phone:event.target.value}))} placeholder="Include country code"/></label>
                    <label>Designation<select required value={form.designation_id || ""} onChange={event => {const item=employeeDesignations.find(option=>option.id===event.target.value);setForm(current=>({...current,designation_id:event.target.value,job_title:item?.name||""}));}}><option value="">Select designation</option>{employeeDesignations.map(item => <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}</select></label>
                    <label>Joining date<input required type="date" value={form.joining_date || ""} onChange={event => setForm(current => ({...current,joining_date:event.target.value}))}/></label>
                    <label>Company<select required value={form.company_id || ""} onChange={event => setForm(current => ({...current,company_id:event.target.value,branch_id:"",department_id:""}))}>
                      <option value="" disabled>Select company</option>
                      {employeeCompanies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                    </select></label>
                    <label>Branch<select required value={form.branch_id || ""} onChange={event => setForm(current => ({...current,branch_id:event.target.value}))}>
                      <option value="" disabled>Select branch</option>
                      {employeeBranches.filter(branch => branch.company_id === form.company_id).map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                    </select></label>
                    <label>Department<select value={form.department_id || ""} onChange={event => setForm(current => ({...current,department_id:event.target.value}))}>
                      <option value="">No department assigned</option>
                      {employeeDepartments.filter(department => department.company_id === form.company_id).map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
                    </select></label>
                    <label>Country<select value={form.country_iso2 || ""} onChange={event => setForm(current => ({...current,country_iso2:event.target.value}))}>
                      <option value="">Not specified</option>
                      {employeeCountries.map(country => <option key={country.iso2} value={country.iso2}>{country.name} ({country.iso2}) · {country.phone_code || "No calling code"}</option>)}
                    </select></label>
                    <label>Employee type<select value={form.employee_type_code || ""} onChange={event => setForm(current => ({...current,employee_type_code:event.target.value}))}>
                      <option value="">Not specified</option>
                      {employeeTypes.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
                    </select></label>
                    <label>Work shift<select value={form.work_shift_code || ""} onChange={event => setForm(current => ({...current,work_shift_code:event.target.value}))}>
                      <option value="">Not specified</option>
                      {employeeShifts.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
                    </select></label>
                    <label>Education level<select value={form.education_level_code || ""} onChange={event => setForm(current => ({...current,education_level_code:event.target.value}))}>
                      <option value="">Not specified</option>
                      {employeeEducationLevels.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
                    </select></label>
                    <label>Marital status<select value={form.marital_status_code || ""} onChange={event => setForm(current => ({...current,marital_status_code:event.target.value}))}>
                      <option value="">Not specified</option>
                      {employeeMaritalStatuses.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
                    </select></label>
                    <label>Salary amount<input required type="number" min="0" step="0.01" value={form.compensation_amount ?? ""} onChange={event => setForm(current => ({...current,compensation_amount:event.target.value}))} placeholder="Enter salary amount"/></label>
                    <label>Salary currency<select required value={form.compensation_currency || ""} onChange={event => setForm(current => ({...current,compensation_currency:event.target.value}))}><option value="">Select currency</option>{employeeCurrencies.map(currency=><option key={currency.code} value={currency.code}>{currency.code} · {currency.name} ({currency.symbol})</option>)}</select></label>
                    <label>Salary calculation<select required value={form.compensation_frequency || ""} onChange={event => setForm(current => ({...current,compensation_frequency:event.target.value}))}>
                      <option value="">Select salary frequency</option>{employeeFrequencies.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}
                    </select></label>
                    <label>Status<select required value={form.status || "active"} onChange={event => setForm(current => ({...current,status:event.target.value}))}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select></label>
                  </div>
                  <p className="ca-branch-id-note">Employee ID is generated by the database using the first four letters of the first name and the next four-digit sequence. Example: Akhil → BZDAKHI0001.</p>
                </>
              ) : active === "departments" ? (
                <div className="ca-branch-fields ca-department-fields">
                  <label>Department name<input required minLength={2} maxLength={100} value={form.name || ""} onChange={event => setForm(current => ({...current,name:event.target.value}))} placeholder="e.g. Human Resources"/></label>
                  <label>Company<select required value={form.company_id || ""} onChange={event => setForm(current => ({...current,company_id:event.target.value,head_profile_id:""}))}>
                    <option value="" disabled>Select company</option>
                    {departmentCompanies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                  </select></label>
                  <label>Department head (optional)<select value={form.head_profile_id || ""} onChange={event => setForm(current => ({...current,head_profile_id:event.target.value}))}>
                    <option value="">No department head assigned</option>
                    {departmentHeads.filter(head => head.company_id === form.company_id).map(head => <option key={head.id} value={head.id}>{head.full_name} · {(head.role_code || "user").replaceAll("_", " ")}</option>)}
                  </select></label>
                  <label>Status<select required value={form.status || "active"} onChange={event => setForm(current => ({...current,status:event.target.value}))}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select></label>
                  <label className="ca-department-description">Description (optional)<textarea maxLength={3000} rows="4" value={form.description || ""} onChange={event => setForm(current => ({...current,description:event.target.value}))} placeholder="Describe the department's responsibilities and scope."/></label>
                </div>
              ) : active === "jobs" ? (
                <div className="ca-branch-fields ca-job-fields">
                  <label>Job title<input required minLength={3} maxLength={120} value={form.title || ""} onChange={event => setForm(current => ({...current,title:event.target.value}))} placeholder="e.g. Senior Software Engineer"/></label>
                  <label>Company<select required value={form.company_id || ""} onChange={event => setForm(current => ({...current,company_id:event.target.value,department_id:""}))}>
                    <option value="" disabled>Select company</option>
                    {jobCompanies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                  </select></label>
                  <label>Department<select value={form.department_id || ""} onChange={event => setForm(current => ({...current,department_id:event.target.value}))}>
                    <option value="">No department</option>
                    {jobDepartments.filter(department => department.company_id === form.company_id).map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
                  </select></label>
                  <label>Job location<input required maxLength={160} value={form.location || ""} onChange={event => setForm(current => ({...current,location:event.target.value}))} placeholder="e.g. London, United Kingdom"/></label>
                  <label>Job category<select value={form.job_category_code || ""} onChange={event => setForm(current => ({...current,job_category_code:event.target.value}))}>
                    <option value="">Not specified</option>
                    {jobCategories.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
                  </select></label>
                  <label>Employment type<select required value={form.employment_type || ""} onChange={event => setForm(current => ({...current,employment_type:event.target.value}))}>
                    <option value="" disabled>Select employment type</option>
                    {jobEmploymentTypes.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
                  </select></label>
                  <label>Work arrangement<select required value={form.workplace_type || ""} onChange={event => setForm(current => ({...current,workplace_type:event.target.value}))}>
                    <option value="" disabled>Select work arrangement</option>
                    {jobWorkArrangements.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
                  </select></label>
                  <label>Number of openings<input required type="number" min="1" max="1000" step="1" value={form.openings || "1"} onChange={event => setForm(current => ({...current,openings:event.target.value}))}/></label>
                  <label>Application deadline<input type="date" value={form.application_deadline || ""} onChange={event => setForm(current => ({...current,application_deadline:event.target.value}))}/></label>
                  <label>Minimum salary (optional)<input type="number" min="0" step="0.01" value={form.salary_min ?? ""} onChange={event => setForm(current => ({...current,salary_min:event.target.value}))} placeholder="e.g. 30000"/></label>
                  <label>Maximum salary (optional)<input type="number" min="0" step="0.01" value={form.salary_max ?? ""} onChange={event => setForm(current => ({...current,salary_max:event.target.value}))} placeholder="e.g. 45000"/></label>
                  <label>Salary currency<select value={form.currency_code || ""} onChange={event => setForm(current => ({...current,currency_code:event.target.value}))}>
                    <option value="">Select currency</option>
                    {jobCurrencies.map(currency => <option key={currency.code} value={currency.code}>{currency.code} · {currency.name} ({currency.symbol})</option>)}
                  </select></label>
                  <label>Listing status<select required value={form.status || "draft"} onChange={event => setForm(current => ({...current,status:event.target.value}))}>
                    <option value="draft">Save as draft</option><option value="open">Publish job</option>
                  </select></label>
                  <label className="ca-job-description">Job description<textarea required minLength={20} maxLength={10000} rows="5" value={form.description || ""} onChange={event => setForm(current => ({...current,description:event.target.value}))} placeholder="Describe the role, responsibilities and what the successful candidate will do."/></label>
                  <label className="ca-job-description">Requirements (optional)<textarea maxLength={10000} rows="4" value={form.requirements || ""} onChange={event => setForm(current => ({...current,requirements:event.target.value}))} placeholder="List experience, qualifications and skills required."/></label>
                </div>
              ) : active === "companies" ? (
                <div className="ca-modal-fields">
                  <label>Company name<input required maxLength={160} value={form.name || ""} onChange={event => setForm(current => ({...current,name:event.target.value}))} placeholder="Enter company name"/></label>
                  <label>Registration No.<input required maxLength={80} value={form.registration_no || ""} onChange={event => setForm(current => ({...current,registration_no:event.target.value}))} placeholder="Enter company registration number"/></label>
                  <label>Country<select required value={form.country_iso2 || ""} onChange={event => setForm(current => ({...current,country_iso2:event.target.value}))}><option value="">Select country</option>{companyCountries.map(country => <option key={country.iso2} value={country.iso2}>{country.name}</option>)}</select></label>
                </div>
              ) : (
                <div className="ca-modal-fields">{(modalFields[active] || []).map(([key,label]) => <label key={key}>{label}<input required={key===modalFields[active]?.[0]?.[0]} value={form[key] || ""} onChange={event => setForm(current => ({...current,[key]:event.target.value}))} placeholder={"Enter "+label.toLowerCase()}/></label>)}</div>
              )}
              <div className="ca-modal-actions">
                <button type="button" className="ca-button secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="ca-button primary" disabled={(active === "companies" && companySaving) || (active === "branches" && branchSaving) || (active === "employees" && employeeSaving) || (active === "jobs" && jobSaving) || (active === "departments" && departmentSaving) || (active === "master_data" && masterDataSaving)}>
                  <Plus size={16}/>{active === "companies" ? (companySaving ? "Creating..." : "Create company") : active === "branches" ? (branchSaving ? "Creating..." : "Create branch") : active === "employees" ? (employeeSaving ? "Saving..." : employeeEditingId ? "Save employee" : "Create employee") : active === "jobs" ? (jobSaving ? "Saving..." : form.status === "open" ? "Publish job" : "Save job draft") : active === "departments" ? (departmentSaving ? "Creating..." : "Create department") : active === "master_data" ? (masterDataSaving ? "Saving..." : masterDataEditingKey !== null ? "Save changes" : "Create record") : "Continue"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {selectedApplicant && (
        <div className="ca-modal-backdrop" onMouseDown={() => setSelectedApplicant(null)}>
          <section className="ca-modal ca-applicant-modal" role="dialog" aria-modal="true" aria-labelledby="ca-applicant-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading">
              <div>
                <span className="ca-eyebrow">APPLICATION REVIEW</span>
                <h2 id="ca-applicant-title">{selectedApplicant.full_name}</h2>
                <p>{selectedApplicant.job?.title || "Vacancy"} · {selectedApplicant.job?.company?.name || "BEAUZEAD"}</p>
              </div>
              <button type="button" onClick={() => setSelectedApplicant(null)} aria-label="Close applicant details"><X size={19}/></button>
            </div>
            <div className="ca-applicant-contact-grid">
              <div><small>EMAIL ADDRESS</small><a href={"mailto:" + selectedApplicant.email}>{selectedApplicant.email}</a></div>
              <div><small>CONTACT NUMBER</small><a href={"tel:" + selectedApplicant.phone}>{selectedApplicant.phone}</a></div>
              <div><small>APPLICATION DATE</small><b>{new Date(selectedApplicant.created_at).toLocaleString()}</b></div>
              <div><small>DEPARTMENT</small><b>{selectedApplicant.job?.department?.name || "—"}</b></div>
            </div>
            <div className="ca-applicant-cv">
              <div><FileText size={19}/><span><b>{selectedApplicant.cv_file_name}</b><small>{(Number(selectedApplicant.cv_size_bytes || 0) / (1024 * 1024)).toFixed(2)} MB · Private CV file</small></span></div>
              <button type="button" className="ca-button secondary" onClick={downloadApplicantCv} disabled={applicantCvLoading}>
                <Download size={15}/>{applicantCvLoading ? "Preparing..." : "Download CV"}
              </button>
            </div>
            <section className="ca-applicant-email-panel">
              <div className="ca-applicant-email-heading">
                <div><span className="ca-eyebrow">APPLICANT NOTIFICATIONS</span><b>Status update email</b></div>
                <StatusTag value={selectedApplicant.status_email_status === "sent" ? "Sent" : selectedApplicant.status_email_status === "failed" ? "Failed" : "Not sent"}/>
              </div>
              <p>{selectedApplicant.status_email_status === "sent"
                ? "The applicant was last emailed about: " + (selectedApplicant.status_email_for || "their application") + (selectedApplicant.status_email_sent_at ? " · " + new Date(selectedApplicant.status_email_sent_at).toLocaleString() : "")
                : selectedApplicant.status_email_status === "failed"
                  ? selectedApplicant.status_email_last_error || "The last email attempt failed."
                  : "A status update email is sent automatically whenever the application status changes."}</p>
              {selectedApplicant.status_email_status === "failed" && (
                <button type="button" className="ca-master-edit" onClick={retryApplicantStatusEmail} disabled={applicantEmailRetrying}>
                  <Mail size={13}/>{applicantEmailRetrying ? "Retrying..." : "Retry email"}
                </button>
              )}
              {selectedApplicant.emailLogs?.length > 0 && (
                <div className="ca-applicant-email-history">
                  <b>Recent email history</b>
                  {selectedApplicant.emailLogs.map(log => (
                    <div key={log.id}>
                      <span>{log.status_value.replaceAll("_"," ")} · {new Date(log.created_at).toLocaleString()}</span>
                      <StatusTag value={log.result === "sent" ? "Sent" : log.result === "failed" ? "Failed" : "Pending"}/>
                      {log.error_message && <small>{log.error_message}</small>}
                    </div>
                  ))}
                </div>
              )}
            </section>
            {selectedApplicant.status === "hired" && selectedApplicant.persistedStatus === "hired" && (
              <AdminHiringPanel
                applicant={selectedApplicant}
                onMessage={message => {
                  setToast(message);
                  window.setTimeout(() => setToast(""), 6000);
                }}
                onEmployeeCreated={() => setApplicantsRefresh(value => value + 1)}
              />
            )}
            {selectedApplicant.status === "hired" && selectedApplicant.persistedStatus !== "hired" && (
              <div className="ca-applicant-email-panel"><p>Save the application status as Hired to unlock offer and onboarding actions.</p></div>
            )}
            <div className="ca-applicant-review-fields">
              <label>Application status
                <select value={selectedApplicant.status} onChange={event => setSelectedApplicant(current => ({...current,status:event.target.value}))}>
                  <option value="submitted">Submitted</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="rejected">Rejected</option>
                  <option value="hired">Hired</option>
                </select>
              </label>
              <label>Internal notes
                <textarea rows="4" maxLength={5000} value={selectedApplicant.internal_notes || ""} onChange={event => setSelectedApplicant(current => ({...current,internal_notes:event.target.value}))} placeholder="Add notes for the recruitment team. These are not visible to the applicant."/>
              </label>
            </div>
            <div className="ca-modal-actions">
              <button type="button" className="ca-button secondary" onClick={() => setSelectedApplicant(null)}>Close</button>
              <button type="button" className="ca-button primary" onClick={saveApplicantReview} disabled={applicantSaving}>
                <Check size={15}/>{applicantSaving ? "Saving..." : "Save review"}
              </button>
            </div>
          </section>
        </div>
      )}
      {selectedEmployee && (
        <div className="ca-modal-backdrop" onMouseDown={() => setSelectedEmployee(null)}>
          <section className="ca-modal ca-employee-detail-modal" role="dialog" aria-modal="true" aria-labelledby="ca-employee-detail-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading">
              <div><span className="ca-eyebrow">EMPLOYEE PROFILE</span><h2 id="ca-employee-detail-title">{selectedEmployee.full_name}</h2><p>{selectedEmployee.employee_code} · {selectedEmployee.job_title || "Employee"}</p></div>
              <button type="button" onClick={() => setSelectedEmployee(null)} aria-label="Close employee details"><X size={19}/></button>
            </div>
            <div className="ca-employee-detail-grid">
              <div className="ca-employee-detail-id"><small>EMPLOYEE ID</small><b>{selectedEmployee.employee_code}</b></div>
              <div><small>STATUS</small><StatusTag value={selectedEmployee.status}/></div>
              <div><small>EMAIL</small><b>{selectedEmployee.email || "—"}</b></div>
              <div><small>PHONE</small><b>{selectedEmployee.phone || "—"}</b></div>
              <div><small>COMPANY</small><b>{employeeCompanies.find(item => item.id === selectedEmployee.company_id)?.name || "—"}</b></div>
              <div><small>BRANCH</small><b>{employeeBranches.find(item => item.id === selectedEmployee.branch_id)?.name || "—"}</b></div>
              <div><small>DEPARTMENT</small><b>{employeeDepartments.find(item => item.id === selectedEmployee.department_id)?.name || "—"}</b></div>
              <div><small>COUNTRY</small><b>{employeeCountries.find(item => item.iso2 === selectedEmployee.country_iso2)?.name || "—"}</b></div>
              <div><small>EMPLOYEE TYPE</small><b>{employeeTypes.find(item => item.code === selectedEmployee.employee_type_code)?.name || "—"}</b></div>
              <div><small>WORK SHIFT</small><b>{employeeShifts.find(item => item.code === selectedEmployee.work_shift_code)?.name || "—"}</b></div>
              <div><small>EDUCATION</small><b>{employeeEducationLevels.find(item => item.code === selectedEmployee.education_level_code)?.name || "—"}</b></div>
              <div><small>MARITAL STATUS</small><b>{employeeMaritalStatuses.find(item => item.code === selectedEmployee.marital_status_code)?.name || "—"}</b></div>
              <div><small>JOINING DATE</small><b>{selectedEmployee.joining_date || "—"}</b></div>
              <div><small>SALARY</small><b>{selectedEmployee.compensation_amount == null ? "—" : [selectedEmployee.compensation_currency,selectedEmployee.compensation_amount,selectedEmployee.compensation_frequency].filter(Boolean).join(" · ")}</b></div>
            </div>
            <EmployeeRecords employee={selectedEmployee} mode="admin"/>
            <div className="ca-modal-actions">
              <button type="button" className="ca-button secondary" onClick={() => setSelectedEmployee(null)}>Close</button>
              {employeeLoginProfile ? (
                <span className="ca-employee-login-state">Login: {employeeLoginProfile.user_id} · {employeeLoginProfile.must_change_password ? "Password change required" : "Active"}</span>
              ) : (
                <button type="button" className="ca-button secondary" onClick={() => {setCredentialEmployee(selectedEmployee);setCredentialForm({userId:selectedEmployee.employee_code||"",password:""});setCredentialResult(null);setSelectedEmployee(null);}}>
                  <LockKeyhole size={15}/>Create login credentials
                </button>
              )}
              <button type="button" className="ca-button primary" onClick={() => {const employee=selectedEmployee;setSelectedEmployee(null);setEmployeeEditingId(employee.id);setForm({full_name:employee.full_name||"",company_id:employee.company_id||"",branch_id:employee.branch_id||"",department_id:employee.department_id||"",country_iso2:employee.country_iso2||"",employee_type_code:employee.employee_type_code||"",work_shift_code:employee.work_shift_code||"",education_level_code:employee.education_level_code||"",marital_status_code:employee.marital_status_code||"",email:employee.email||"",phone:employee.phone||"",job_title:employee.job_title||"",designation_id:employee.designation_id||"",joining_date:employee.joining_date||"",compensation_amount:employee.compensation_amount??"",compensation_currency:employee.compensation_currency||"",compensation_frequency:employee.compensation_frequency||"annual",status:employee.status||"active"});setModalOpen(true);}}><Pencil size={15}/>Edit employee</button>
            </div>
          </section>
        </div>
      )}
      {credentialEmployee && (
        <div className="ca-modal-backdrop" onMouseDown={() => {if(!credentialSaving){setCredentialEmployee(null);setCredentialResult(null);}}}>
          <section className="ca-modal ca-credential-modal" role="dialog" aria-modal="true" aria-labelledby="ca-credential-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading"><div><span className="ca-eyebrow">EMPLOYEE ACCOUNT</span><h2 id="ca-credential-title">{credentialResult ? "Login credentials created" : "Create login credentials"}</h2><p>{credentialEmployee.full_name} · {credentialEmployee.employee_code}</p></div><button type="button" onClick={() => {setCredentialEmployee(null);setCredentialResult(null);}} aria-label="Close dialog"><X size={19}/></button></div>
            {credentialResult ? (
              <div className="ca-credential-success"><b>Employee login is ready.</b><p>Share these credentials securely. The employee will be required to replace the temporary password at first sign-in.</p><div><small>USER ID</small><strong>{credentialResult.userId}</strong></div><div><small>TEMPORARY PASSWORD</small><strong>{credentialForm.password}</strong></div><button type="button" className="ca-button primary" onClick={() => {setCredentialEmployee(null);setCredentialResult(null);setEmployeeRefresh(value=>value+1);}}>Done</button></div>
            ) : (
              <form onSubmit={createEmployeeLogin}>
                <label className="ca-field"><span>Employee User ID</span><input value={credentialForm.userId} onChange={event=>setCredentialForm(current=>({...current,userId:event.target.value.toUpperCase()}))} minLength={3} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,39}" autoComplete="off" required/><small>Use the employee ID or another unique login ID.</small></label>
                <label className="ca-field"><span>Temporary password</span><input type="password" value={credentialForm.password} onChange={event=>setCredentialForm(current=>({...current,password:event.target.value}))} minLength={14} maxLength={128} autoComplete="new-password" required/><small>Minimum 14 characters. Employee must change it on first login.</small></label>
                <div className="ca-modal-actions"><button type="button" className="ca-button secondary" disabled={credentialSaving} onClick={()=>setCredentialEmployee(null)}>Cancel</button><button type="submit" className="ca-button primary" disabled={credentialSaving}><LockKeyhole size={15}/>{credentialSaving?"Creating account…":"Create credentials"}</button></div>
              </form>
            )}
          </section>
        </div>
      )}
      {selectedBranch && (
        <div className="ca-modal-backdrop" onMouseDown={() => setSelectedBranch(null)}>
          <section className="ca-modal ca-branch-detail-modal" role="dialog" aria-modal="true" aria-labelledby="ca-branch-detail-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading">
              <div><span className="ca-eyebrow">BRANCH DETAILS</span><h2 id="ca-branch-detail-title">{selectedBranch.name}</h2><p>{selectedBranch.branchCode} · {selectedBranch.company}</p></div>
              <button type="button" onClick={() => setSelectedBranch(null)} aria-label="Close branch details"><X size={19}/></button>
            </div>
            <div className="ca-branch-detail-grid">
              <div className="ca-branch-detail-id"><small>BRANCH ID</small><b>{selectedBranch.branchCode}</b></div>
              <div><small>STATUS</small><StatusTag value={selectedBranch.status}/></div>
              <div className="ca-branch-detail-wide"><small>FULL ADDRESS</small><b>{selectedBranch.address}</b></div>
              <div><small>CITY</small><b>{selectedBranch.city}</b></div>
              <div><small>STATE</small><b>{selectedBranch.state}</b></div>
              <div><small>COUNTRY</small><b>{selectedBranch.country}</b></div>
              <div><small>PINCODE / POSTAL CODE</small><b>{selectedBranch.pincode}</b></div>
              <div className="ca-branch-detail-wide"><small>ASSIGNED STAFF</small><b>{selectedBranch.assignedTo}</b></div>
            </div>
            <div className="ca-modal-actions"><button type="button" className="ca-button secondary" onClick={() => setSelectedBranch(null)}>Close</button></div>
          </section>
        </div>
      )}
      {signOutOpen && (
        <div className="ca-modal-backdrop" onMouseDown={() => setSignOutOpen(false)}>
          <section className="ca-modal ca-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="ca-signout-title" onMouseDown={event => event.stopPropagation()}>
            <div className="ca-modal-heading">
              <div><span className="ca-eyebrow">ACCOUNT</span><h2 id="ca-signout-title">Sign out?</h2><p>Are you sure you want to sign out of the BEAUZEAD administration portal?</p></div>
              <button type="button" onClick={() => setSignOutOpen(false)} aria-label="Close dialog"><X size={19}/></button>
            </div>
            <div className="ca-modal-actions">
              <button type="button" className="ca-button secondary" onClick={() => setSignOutOpen(false)}>Cancel</button>
              <button type="button" className="ca-button primary" onClick={confirmSignOut}><LogOut size={15}/> Sign out</button>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="ca-toast"><Check size={16}/>{toast}</div>}
      <MessengerWidget profile={profile}/>
    </div>
  );
}

export default AdminDashboard;