import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, FileText, LoaderCircle, ShieldCheck, UploadCloud } from "lucide-react";
import { supabase } from "./supabase";
import "./EmployeeOnboarding.css";

const ACCEPTED = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

export default function EmployeeOnboarding() {
  const { token = "" } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data: result, error: invokeError } = await supabase.functions.invoke("public-employee-documents", {
        body: { action: "get", token },
      });
      if (invokeError) {
        let message = invokeError.message || "This upload link could not be opened.";
        try { const body = await invokeError.context?.json?.(); if (body?.error) message = body.error; } catch {}
        throw new Error(message);
      }
      if (!result?.success) throw new Error(result?.error || "This upload link is no longer available.");
      setData(result);
    } catch (e) {
      setError(e?.message || "This upload link could not be opened.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [token]);

  const uploadFile = async (documentType, file) => {
    if (!file) return;
    setUploading(documentType);
    setNotice("");
    setError("");
    try {
      const form = new FormData();
      form.append("action", "upload");
      form.append("token", token);
      form.append("documentType", documentType);
      form.append("file", file);
      const { data: result, error: invokeError } = await supabase.functions.invoke("public-employee-documents", { body: form });
      if (invokeError) {
        let message = invokeError.message || "Upload failed.";
        try { const body = await invokeError.context?.json?.(); if (body?.error) message = body.error; } catch {}
        throw new Error(message);
      }
      if (!result?.success) throw new Error(result?.error || "Upload failed.");
      setData(current => ({ ...current, documents: [result.document, ...(current?.documents || [])] }));
      setNotice(documentType + " uploaded securely.");
    } catch (e) {
      setError(e?.message || "Could not upload this document.");
    } finally {
      setUploading("");
    }
  };

  const uploadedFor = type => (data?.documents || []).filter(doc => doc.document_type === type);

  return (
    <main className="onboarding-page">
      <div className="onboarding-shell">
        <header className="onboarding-brand"><span>BEAUZEAD</span><small>EMPLOYEE ONBOARDING</small></header>
        {loading ? (
          <section className="onboarding-state"><LoaderCircle className="spin" size={26}/><h1>Opening your secure upload link</h1><p>Please wait while we verify your request.</p></section>
        ) : error && !data ? (
          <section className="onboarding-state"><ShieldCheck size={30}/><h1>Upload link unavailable</h1><p>{error}</p><Link to="/careers">Return to careers</Link></section>
        ) : (
          <>
            <section className="onboarding-intro">
              <span className="onboarding-eyebrow">PRIVATE DOCUMENT UPLOAD</span>
              <h1>Welcome, {data?.applicant?.name}</h1>
              <p>Upload the documents requested by our Human Resources team for your onboarding.</p>
              <div className="onboarding-position"><b>{data?.applicant?.position}</b><span>{data?.applicant?.company}</span></div>
              <div className="onboarding-security"><ShieldCheck size={16}/> Your files are sent through an encrypted connection and stored privately. No account or sign-in is required.</div>
            </section>
            {error && <div className="onboarding-alert error">{error}</div>}
            {notice && <div className="onboarding-alert success"><CheckCircle2 size={16}/>{notice}</div>}
            <section className="onboarding-documents">
              <div className="onboarding-section-head"><div><span className="onboarding-eyebrow">DOCUMENT CHECKLIST</span><h2>Requested documents</h2></div><small>{data?.documents?.length || 0} uploaded</small></div>
              {(data?.requestedDocuments || []).map((type, index) => {
                const uploaded = uploadedFor(type);
                return (
                  <article className="onboarding-document" key={type}>
                    <div className="onboarding-document-icon"><FileText size={19}/></div>
                    <div className="onboarding-document-main">
                      <b>{index + 1}. {type}</b>
                      {uploaded.length ? uploaded.map(doc => (
                        <span className="onboarding-uploaded" key={doc.id}><CheckCircle2 size={13}/>{doc.file_name} · {doc.review_status === "approved" ? "Approved" : "Received"}</span>
                      )) : <small>Not uploaded yet</small>}
                    </div>
                    <label className={"onboarding-upload-button" + (uploading === type ? " is-loading" : "")}>
                      {uploading === type ? <LoaderCircle className="spin" size={15}/> : <UploadCloud size={15}/>}
                      {uploading === type ? "Uploading" : uploaded.length ? "Upload another" : "Choose file"}
                      <input type="file" accept={ACCEPTED} disabled={Boolean(uploading)} onChange={event => {
                        const file = event.target.files?.[0];
                        if (file) uploadFile(type, file);
                        event.target.value = "";
                      }}/>
                    </label>
                  </article>
                );
              })}
            </section>
            <footer className="onboarding-footer">
              <p>Accepted formats: PDF, DOC, DOCX, JPG and PNG. Maximum size: 8 MB per file.</p>
              <p>This secure upload link expires on {new Date(data?.expiresAt).toLocaleDateString()}.</p>
              <span>BEAUZEAD LTD · Human Resources</span>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
