import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, FileCheck2, FileText, LoaderCircle, Mail, UserPlus } from "lucide-react";
import { supabase } from "./supabase";
import "./AdminHiringPanel.css";

const DOCUMENT_OPTIONS = [
  "Government-issued ID / Passport",
  "Tax identification (PAN or equivalent)",
  "Address proof",
  "Educational certificates",
  "Previous employment / experience letters",
  "Bank account proof",
  "Passport-size photograph",
];
const dateAfter = days => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const initialOffer = applicant => ({
  branch_id: "",
  department_id: applicant?.job?.department_id || "",
  job_title: applicant?.job?.title || "",
  employment_type_code: "",
  work_arrangement_code: "",
  joining_date: dateAfter(30),
  compensation_amount: "",
  compensation_currency: "INR",
  compensation_frequency: "monthly",
  probation_months: "3",
  reporting_to: "",
  offer_valid_until: dateAfter(7),
});

function HiringAction({ children, onClick, disabled, secondary = false }) {
  return <button type="button" className={"ca-hiring-action" + (secondary ? " secondary" : "")} onClick={onClick} disabled={disabled}>{children}</button>;
}

export default function AdminHiringPanel({ applicant, onMessage, onEmployeeCreated }) {
  const [branches, setBranches] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [employmentTypes, setEmploymentTypes] = useState([]);
  const [workArrangements, setWorkArrangements] = useState([]);
  const [offer, setOffer] = useState(null);
  const [documentRequest, setDocumentRequest] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [offerForm, setOfferForm] = useState(() => initialOffer(applicant));
  const [selectedDocs, setSelectedDocs] = useState(DOCUMENT_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const companyId = applicant?.job?.company_id;
  const selectedBranch = branches.find(item => item.id === offerForm.branch_id);
  const availableDepartments = useMemo(() => departments.filter(item => item.company_id === companyId), [departments, companyId]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [
        branchResult, departmentResult, currencyResult, typeResult, arrangementResult,
        offerResult, requestResult, documentResult, employeeResult,
      ] = await Promise.all([
        supabase.from("branches").select("id,name,company_id").eq("company_id", companyId).eq("status", "active").order("name"),
        supabase.from("departments").select("id,name,company_id").eq("company_id", companyId).eq("status", "active").order("name"),
        supabase.from("currencies").select("code,name,symbol").eq("is_active", true).order("name"),
        supabase.from("employment_types").select("code,label").eq("is_active", true).order("sort_order"),
        supabase.from("work_arrangements").select("code,label").eq("is_active", true).order("sort_order"),
        supabase.from("employee_offers").select("id,branch_id,department_id,job_title,employment_type_code,work_arrangement_code,joining_date,compensation_amount,compensation_currency,compensation_frequency,probation_months,reporting_to,offer_valid_until,offer_status,email_sent_at,email_last_error").eq("application_id", applicant.id).maybeSingle(),
        supabase.from("employee_document_requests").select("requested_documents,expires_at,email_sent_at,email_last_error").eq("application_id", applicant.id).maybeSingle(),
        supabase.from("employee_documents").select("id,document_type,storage_path,file_name,content_type,size_bytes,review_status,review_notes,uploaded_at").eq("application_id", applicant.id).order("uploaded_at", { ascending: false }),
        applicant.employee_id ? supabase.from("employees").select("id,employee_code,status,branch:branches(name),department:departments(name)").eq("id", applicant.employee_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      const failed = [branchResult,departmentResult,currencyResult,typeResult,arrangementResult,offerResult,requestResult,documentResult,employeeResult].find(result => result.error);
      if (failed) throw failed.error;
      setBranches(branchResult.data || []);
      setDepartments(departmentResult.data || []);
      setCurrencies(currencyResult.data || []);
      setEmploymentTypes(typeResult.data || []);
      setWorkArrangements(arrangementResult.data || []);
      setOffer(offerResult.data || null);
      setDocumentRequest(requestResult.data || null);
      setDocuments(documentResult.data || []);
      setEmployee(employeeResult.data || null);
      if (offerResult.data) {
        const o = offerResult.data;
        setOfferForm({
          branch_id: o.branch_id || "",
          department_id: o.department_id || "",
          job_title: o.job_title || applicant?.job?.title || "",
          employment_type_code: o.employment_type_code || "",
          work_arrangement_code: o.work_arrangement_code || "",
          joining_date: o.joining_date || dateAfter(30),
          compensation_amount: String(o.compensation_amount ?? ""),
          compensation_currency: o.compensation_currency || "INR",
          compensation_frequency: o.compensation_frequency || "monthly",
          probation_months: o.probation_months == null ? "" : String(o.probation_months),
          reporting_to: o.reporting_to || "",
          offer_valid_until: o.offer_valid_until || dateAfter(7),
        });
      } else {
        setOfferForm(current => ({ ...initialOffer(applicant), branch_id: current.branch_id || branchResult.data?.[0]?.id || "" }));
      }
    } catch (e) {
      setError(e?.message || "Could not load hiring details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [applicant.id]);

  const updateForm = event => setOfferForm(current => ({ ...current, [event.target.name]: event.target.value }));

  const invokeHiring = async (action, payload = {}) => {
    const { data, error: invokeError } = await supabase.functions.invoke("manage-hiring", {
      body: { action, applicationId: applicant.id, ...payload },
    });
    if (invokeError) {
      let message = invokeError.message || "Hiring action failed.";
      try { const response = await invokeError.context?.json?.(); if (response?.error) message = response.error; } catch {}
      throw new Error(message);
    }
    if (!data?.success) throw new Error(data?.error || data?.message || "Hiring action failed.");
    return data;
  };

  const sendOffer = async () => {
    setBusy("offer");
    setError("");
    try {
      const result = await invokeHiring("send_offer", {
        branchId: offerForm.branch_id,
        departmentId: offerForm.department_id || null,
        jobTitle: offerForm.job_title,
        employmentTypeCode: offerForm.employment_type_code || null,
        workArrangementCode: offerForm.work_arrangement_code || null,
        joiningDate: offerForm.joining_date,
        compensationAmount: offerForm.compensation_amount,
        compensationCurrency: offerForm.compensation_currency,
        compensationFrequency: offerForm.compensation_frequency,
        probationMonths: offerForm.probation_months,
        reportingTo: offerForm.reporting_to,
        offerValidUntil: offerForm.offer_valid_until,
      });
      if (result.emailSent) onMessage("Formal offer letter emailed successfully.");
      else onMessage("Offer details saved, but email failed: " + (result.error || "Check Resend configuration."));
      await load();
    } catch (e) {
      setError(e?.message || "Could not send the offer letter.");
    } finally {
      setBusy("");
    }
  };


  const markOfferAccepted = async () => {
    if (!window.confirm("Have you received the candidate's written acceptance by email? Only confirm after receiving it.")) return;
    setBusy("accept");
    setError("");
    try {
      await invokeHiring("record_acceptance");
      onMessage("Candidate offer acceptance recorded.");
      await load();
    } catch (e) {
      setError(e?.message || "Could not record offer acceptance.");
    } finally {
      setBusy("");
    }
  };

  const requestDocuments = async () => {
    setBusy("documents");
    setError("");
    try {
      const result = await invokeHiring("request_documents", { requestedDocuments: selectedDocs });
      onMessage(result.emailSent ? "Document upload request emailed. The private link expires in 30 days." : "Request saved, but email failed: " + (result.error || "Check Resend configuration."));
      await load();
    } catch (e) {
      setError(e?.message || "Could not send the document request.");
    } finally {
      setBusy("");
    }
  };

  const createEmployee = async () => {
    if (!window.confirm("Create the employee record now? This assigns a permanent Employee ID and saves the selected company, branch and department. Continue only after the candidate has accepted the offer and HR checks are complete.")) return;
    setBusy("employee");
    setError("");
    try {
      const result = await invokeHiring("finalize_employee");
      setEmployee({ id: result.employeeId, employee_code: result.employeeCode, status: "active" });
      onMessage("Employee record created. Employee ID: " + result.employeeCode);
      onEmployeeCreated?.();
    } catch (e) {
      setError(e?.message || "Could not create the employee record.");
    } finally {
      setBusy("");
    }
  };

  const downloadDocument = async document => {
    try {
      const { data, error: signedError } = await supabase.storage.from("employee-onboarding-documents").createSignedUrl(document.storage_path, 60, { download: document.file_name });
      if (signedError) throw signedError;
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (e) { setError(e?.message || "Could not prepare a secure download."); }
  };

  return (
    <section className="ca-hiring-panel">
      <div className="ca-hiring-heading"><div><span className="ca-eyebrow">POST-HIRE WORKFLOW</span><h3>Offer & onboarding</h3><p>Prepare the formal offer, collect documents, then create the employee record.</p></div></div>
      {loading ? <div className="ca-hiring-loading"><LoaderCircle size={16}/> Loading hiring details…</div> : (
        <>
          {error && <div className="ca-hiring-error">{error}</div>}
          {employee ? (
            <div className="ca-hiring-employee">
              <CheckCircle2 size={19}/>
              <div><b>Employee record created</b><strong>{employee.employee_code}</strong><small>{employee.branch?.name || selectedBranch?.name || "Branch assigned"}{employee.department?.name ? " · " + employee.department.name : ""}</small></div>
            </div>
          ) : (
            <>
              <div className="ca-hiring-subhead"><FileText size={15}/><b>Formal offer letter</b>{offer?.offer_status && <span>{offer.offer_status.replaceAll("_"," ")}</span>}</div>
              <div className="ca-hiring-fields">
                <label>Position title<input name="job_title" value={offerForm.job_title} onChange={updateForm} maxLength={120}/></label>
                <label>Branch <select name="branch_id" value={offerForm.branch_id} onChange={updateForm}><option value="">Select branch</option>{branches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Department <select name="department_id" value={offerForm.department_id} onChange={updateForm}><option value="">Select department</option>{availableDepartments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Employment type <select name="employment_type_code" value={offerForm.employment_type_code} onChange={updateForm}><option value="">Select type</option>{employmentTypes.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
                <label>Work arrangement <select name="work_arrangement_code" value={offerForm.work_arrangement_code} onChange={updateForm}><option value="">Select arrangement</option>{workArrangements.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
                <label>Joining date<input type="date" name="joining_date" value={offerForm.joining_date} onChange={updateForm}/></label>
                <label>Compensation amount<input type="number" min="1" step="0.01" name="compensation_amount" value={offerForm.compensation_amount} onChange={updateForm} placeholder="e.g. 45000"/></label>
                <label>Currency <select name="compensation_currency" value={offerForm.compensation_currency} onChange={updateForm}>{currencies.map(item => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}</select></label>
                <label>Pay frequency <select name="compensation_frequency" value={offerForm.compensation_frequency} onChange={updateForm}><option value="annual">Annual</option><option value="monthly">Monthly</option><option value="hourly">Hourly</option></select></label>
                <label>Probation (months)<input type="number" min="0" max="36" name="probation_months" value={offerForm.probation_months} onChange={updateForm}/></label>
                <label>Reporting to<input name="reporting_to" value={offerForm.reporting_to} onChange={updateForm} maxLength={120} placeholder="Manager name (optional)"/></label>
                <label>Offer valid until<input type="date" name="offer_valid_until" value={offerForm.offer_valid_until} onChange={updateForm}/></label>
              </div>
              {offer?.email_last_error && <p className="ca-hiring-error">{offer.email_last_error}</p>}
              {offer?.offer_status === "accepted" && <p className="ca-hiring-accepted"><CheckCircle2 size={14}/> Candidate acceptance has been recorded by HR.</p>}
              {offer?.offer_status !== "accepted" && <div className="ca-hiring-actions"><HiringAction onClick={sendOffer} disabled={Boolean(busy) || !branches.length || !currencies.length}>{busy === "offer" ? <LoaderCircle size={14}/> : <Mail size={14}/>} {offer?.offer_status === "sent" ? "Save & resend offer" : "Generate PDF & send offer"}</HiringAction></div>}
              {offer?.offer_status === "sent" && <div className="ca-hiring-actions"><HiringAction secondary onClick={markOfferAccepted} disabled={Boolean(busy)}>{busy === "accept" ? <LoaderCircle size={14}/> : <CheckCircle2 size={14}/>} Mark offer accepted</HiringAction></div>}
            </>
          )}
          {["sent", "accepted"].includes(offer?.offer_status) && (
            <div className="ca-hiring-docs">
              <div className="ca-hiring-subhead"><FileCheck2 size={15}/><b>Request certificates & documents</b>{documentRequest?.email_sent_at && <span>Sent {new Date(documentRequest.email_sent_at).toLocaleDateString()}</span>}</div>
              <p>Select the documents you need. The candidate receives a private upload link by email; no account is required.</p>
              <div className="ca-hiring-checklist">
                {DOCUMENT_OPTIONS.map(item => <label key={item}><input type="checkbox" checked={selectedDocs.includes(item)} onChange={event => setSelectedDocs(current => event.target.checked ? [...current,item] : current.filter(value => value !== item))}/>{item}</label>)}
              </div>
              {documentRequest?.email_last_error && <small className="ca-hiring-error">{documentRequest.email_last_error}</small>}
              <div className="ca-hiring-actions"><HiringAction onClick={requestDocuments} disabled={Boolean(busy) || !selectedDocs.length}>{busy === "documents" ? <LoaderCircle size={14}/> : <Mail size={14}/>} {documentRequest?.email_sent_at ? "Send updated document request" : "Email upload request"}</HiringAction></div>
              <div className="ca-hiring-uploaded">
                <b>Uploaded documents ({documents.length})</b>
                {!documents.length ? <small>No documents uploaded yet.</small> : documents.map(document => (
                  <div key={document.id}><span><FileText size={14}/><span><b>{document.document_type}</b><small>{document.file_name} · {new Date(document.uploaded_at).toLocaleDateString()}</small></span></span><button type="button" onClick={() => downloadDocument(document)}><Download size={13}/> Download</button></div>
                ))}
              </div>
            </div>
          )}
          {!employee && offer?.offer_status === "accepted" && (
            <div className="ca-hiring-finalize">
              <p><b>Employee ID assignment</b><br/>Create the employee record after the candidate has accepted the offer and HR has checked the submitted documents. The database generates the permanent ID automatically.</p>
              <HiringAction onClick={createEmployee} disabled={Boolean(busy)}>{busy === "employee" ? <LoaderCircle size={14}/> : <UserPlus size={14}/>} Create employee record & assign ID</HiringAction>
            </div>
          )}
        </>
      )}
    </section>
  );
}
