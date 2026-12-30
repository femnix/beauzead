import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const RESEND_FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") || "";
const RESEND_REPLY_TO = Deno.env.get("RESEND_REPLY_TO_EMAIL") || "";
const ORIGINS = new Set(["https://beauzead.com", "https://www.beauzead.com"]);
const HR_ROLES = new Set(["super_admin", "company_admin", "hr_manager", "recruiter"]);
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "https://beauzead.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}
function respond(payload: Record<string, unknown>, status: number, h: HeadersInit) {
  return new Response(JSON.stringify(payload), { status, headers: { ...Object.fromEntries(new Headers(h)), "Content-Type": "application/json" } });
}
function esc(v: unknown) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]!));
}
function uuid(v: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v); }
function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
}
async function hashToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
async function sendEmail(to: string, subject: string, html: string, text: string, attachment?: { filename: string; content: string }) {
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) throw new Error("Resend is not configured. Check RESEND_API_KEY and RESEND_FROM_EMAIL.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: RESEND_FROM_EMAIL, to: [to], subject, html, text,
      ...(RESEND_REPLY_TO ? { reply_to: RESEND_REPLY_TO } : {}),
      ...(attachment ? { attachments: [attachment] } : {}),
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result?.id) throw new Error(String(result?.message || result?.error || "Resend rejected the email."));
  return String(result.id);
}
async function makePdf(d: {
  applicant: string; company: string; title: string; branch: string; department: string;
  startDate: string; amount: number; currency: string; frequency: string;
  probation: number | null; manager: string | null; validUntil: string;
}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.12, 0.12, 0.12);
  const muted = rgb(0.42, 0.40, 0.36);
  let y = 790;
  const line = (s: string, size = 11, font = regular, color = ink, gap = 22) => {
    page.drawText(s, { x: 54, y, size, font, color, maxWidth: 487 });
    y -= gap;
  };
  line("BEAUZEAD", 24, bold, ink, 34);
  line(d.company, 10, regular, muted, 28);
  page.drawLine({ start: { x: 54, y }, end: { x: 541, y }, thickness: 1, color: rgb(0.78, 0.67, 0.45) }); y -= 36;
  line("LETTER OF EMPLOYMENT OFFER", 17, bold, ink, 35);
  line(new Date().toLocaleDateString("en-GB"), 10, regular, muted, 30);
  line("Dear " + d.applicant + ",", 11, regular, ink, 28);
  line("We are pleased to offer you the position of " + d.title + " with " + d.company + ".", 11, regular, ink, 32);
  line("POSITION DETAILS", 10, bold, muted, 20);
  line("Role: " + d.title, 11, regular, ink, 19);
  line("Branch: " + d.branch, 11, regular, ink, 19);
  line("Department: " + (d.department || "As assigned"), 11, regular, ink, 19);
  line("Proposed joining date: " + d.startDate, 11, regular, ink, 19);
  line("COMPENSATION", 10, bold, muted, 20);
  line("Compensation: " + d.currency + " " + d.amount.toLocaleString("en-IN") + " (" + d.frequency + ")", 11, regular, ink, 19);
  if (d.probation !== null) line("Probation period: " + d.probation + " month(s)", 11, regular, ink, 19);
  if (d.manager) line("Reports to: " + d.manager, 11, regular, ink, 19);
  y -= 9;
  line("This offer is subject to verification of the information and documents requested by Human Resources, completion of onboarding, and execution of applicable employment agreements and policies.", 10, regular, ink, 42);
  line("Please reply to the offer email with your decision by " + d.validUntil + ".", 10, regular, ink, 30);
  line("We look forward to welcoming you to the team.", 10, regular, ink, 32);
  line("For " + d.company + ",", 10, regular, ink, 26);
  line("Human Resources", 11, bold, ink, 18);
  line("BEAUZEAD", 10, bold, muted, 20);
  page.drawText("Confidential · Formal offer of employment", { x: 54, y: 31, size: 8, font: regular, color: muted });
  return await pdf.save();
}
function toBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const h = cors(origin);
  if (origin && !ORIGINS.has(origin)) return respond({ error: "Origin not allowed." }, 403, h);
  if (request.method === "OPTIONS") return new Response("ok", { headers: h });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405, h);

  try {
    const bearer = request.headers.get("authorization") || "";
    const jwt = bearer.startsWith("Bearer ") ? bearer.slice(7) : "";
    if (!jwt) return respond({ error: "Please sign in as an authorised HR user." }, 401, h);
    const { data: auth, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !auth.user) return respond({ error: "Your admin session is invalid." }, 401, h);
    const { data: profile } = await admin.from("user_profiles").select("id,role_code,company_id,is_active").eq("id", auth.user.id).maybeSingle();
    if (!profile?.is_active || !HR_ROLES.has(profile.role_code)) return respond({ error: "You are not authorised to manage hiring." }, 403, h);

    const body = await request.json();
    const action = String(body.action || "");
    const applicationId = String(body.applicationId || "");
    if (!uuid(applicationId)) return respond({ error: "Invalid applicant reference." }, 400, h);

    const { data: applicant, error: applicantError } = await admin.from("job_applications")
      .select("id,job_id,full_name,email,phone,status,employee_id,job:jobs!job_applications_job_id_fkey(id,title,company_id,department_id,company:companies(name))")
      .eq("id", applicationId).maybeSingle();
    if (applicantError || !applicant || !applicant.job) return respond({ error: "Applicant not found." }, 404, h);
    const job = applicant.job as { id: string; title: string; company_id: string; department_id: string | null; company: { name: string } | null };
    if (profile.role_code !== "super_admin" &&
      !(["company_admin", "hr_manager", "recruiter"].includes(profile.role_code) && (!profile.company_id || profile.company_id === job.company_id))) {
      return respond({ error: "You cannot manage hiring for this company." }, 403, h);
    }

    if (action === "send_offer") {
      if (applicant.status !== "hired") return respond({ error: "Mark the applicant as Hired before preparing an offer." }, 409, h);
      const branchId = String(body.branchId || "");
      const departmentId = body.departmentId ? String(body.departmentId) : null;
      const title = String(body.jobTitle || job.title).trim();
      const startDate = String(body.joiningDate || "");
      const amount = Number(body.compensationAmount);
      const currency = String(body.compensationCurrency || "").toUpperCase();
      const frequency = String(body.compensationFrequency || "");
      const validUntil = String(body.offerValidUntil || "");
      const probation = body.probationMonths === "" || body.probationMonths == null ? null : Number(body.probationMonths);
      const manager = String(body.reportingTo || "").trim().slice(0, 120) || null;
      if (!uuid(branchId) || title.length < 2 || title.length > 120 || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
        !Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(currency) ||
        !["annual", "monthly", "hourly"].includes(frequency) || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil) ||
        (probation !== null && (!Number.isInteger(probation) || probation < 0 || probation > 36))) {
        return respond({ error: "Complete all required offer details with valid values." }, 400, h);
      }
      const { data: branch } = await admin.from("branches").select("id,name,company_id,status,country_iso2").eq("id", branchId).maybeSingle();
      if (!branch || branch.status !== "active" || branch.company_id !== job.company_id) return respond({ error: "Select an active branch belonging to the applicant's company." }, 400, h);
      let departmentName = "";
      if (departmentId) {
        const { data: dep } = await admin.from("departments").select("id,name,company_id,status").eq("id", departmentId).maybeSingle();
        if (!dep || dep.status !== "active" || dep.company_id !== job.company_id) return respond({ error: "Select an active department belonging to the applicant's company." }, 400, h);
        departmentName = dep.name;
      }
      const { data: company } = await admin.from("companies").select("name").eq("id", job.company_id).single();
      const { data: offer, error: offerError } = await admin.from("employee_offers").upsert({
        application_id: applicant.id, company_id: job.company_id, branch_id: branchId, department_id: departmentId,
        job_title: title, employment_type_code: body.employmentTypeCode || null,
        work_arrangement_code: body.workArrangementCode || null, joining_date: startDate,
        compensation_amount: amount, compensation_currency: currency, compensation_frequency: frequency,
        probation_months: probation, reporting_to: manager, offer_valid_until: validUntil,
        offer_status: "draft", email_last_error: null, created_by: auth.user.id, updated_at: new Date().toISOString(),
      }, { onConflict: "application_id" }).select("id").single();
      if (offerError || !offer) throw new Error("Could not save offer details: " + (offerError?.message || "unknown error"));
      const companyName = company?.name || "BEAUZEAD";
      const pdf = await makePdf({
        applicant: applicant.full_name, company: companyName, title, branch: branch.name, department: departmentName,
        startDate, amount, currency, frequency, probation, manager, validUntil,
      });
      const html = "<!doctype html><html><body style='margin:0;padding:30px 12px;background:#f6f5f0;font-family:Arial;color:#24231f'><table width='100%'><tr><td align='center'><table width='100%' style='max-width:620px;background:#fff;border:1px solid #e9e5db'><tr><td style='padding:25px 30px;background:#111;color:#fff;font-size:22px;letter-spacing:2px;font-weight:bold'>BEAUZEAD</td></tr><tr><td style='padding:34px 30px'><p style='color:#9a814f;font-weight:bold;letter-spacing:2px;font-size:11px'>EMPLOYMENT OFFER</p><h1 style='font-size:24px'>Congratulations, " + esc(applicant.full_name) + ".</h1><p style='font-size:15px;line-height:1.7'>We are pleased to offer you the position of <b>" + esc(title) + "</b> at " + esc(companyName) + ". Your formal offer letter is attached as a PDF.</p><p style='font-size:14px;line-height:1.7'>Please review the attached letter and reply to this email with your decision by <b>" + esc(validUntil) + "</b>. Our Human Resources team will share onboarding instructions separately.</p><p style='font-size:14px'>Regards,<br><b>Human Resources · BEAUZEAD</b></p></td></tr></table></td></tr></table></body></html>";
      const plain = "Hello " + applicant.full_name + ",\n\nWe are pleased to offer you " + title + " at " + companyName + ". Your formal offer letter is attached as a PDF. Please review it and reply with your decision by " + validUntil + ".\n\nRegards,\nHuman Resources · BEAUZEAD";
      try {
        const resendId = await sendEmail(applicant.email, "Employment offer from " + companyName + " – " + title, html, plain, { filename: "BEAUZEAD_Offer_Letter.pdf", content: toBase64(pdf) });
        const { error: saveError } = await admin.from("employee_offers").update({
          offer_status: "sent", email_sent_at: new Date().toISOString(), email_resend_id: resendId, email_last_error: null,
        }).eq("id", offer.id);
        if (saveError) throw saveError;
        return respond({ success: true, offerId: offer.id, emailSent: true, message: "Offer letter sent." }, 200, h);
      } catch (mailError) {
        const reason = mailError instanceof Error ? mailError.message : "Email could not be sent.";
        await admin.from("employee_offers").update({ email_last_error: reason }).eq("id", offer.id);
        return respond({ success: false, offerId: offer.id, emailSent: false, error: reason }, 200, h);
      }
    }

    if (action === "record_acceptance") {
      if (applicant.status !== "hired") return respond({ error: "Only hired applicants can proceed with an offer." }, 409, h);
      const { data: offer } = await admin.from("employee_offers").select("id,offer_status").eq("application_id", applicant.id).maybeSingle();
      if (!offer || offer.offer_status !== "sent") return respond({ error: "Only a sent offer can be marked as accepted." }, 409, h);
      const { error: acceptanceError } = await admin.from("employee_offers").update({
        offer_status: "accepted", updated_at: new Date().toISOString(),
      }).eq("id", offer.id);
      if (acceptanceError) throw acceptanceError;
      return respond({ success: true, message: "Offer acceptance recorded by HR." }, 200, h);
    }

    if (action === "request_documents") {
      if (applicant.status !== "hired") return respond({ error: "Only hired applicants can proceed with onboarding." }, 409, h);
      const { data: offer } = await admin.from("employee_offers").select("id,offer_status").eq("application_id", applicant.id).maybeSingle();
      if (!offer || !["sent", "accepted"].includes(offer.offer_status)) return respond({ error: "Send the offer letter before requesting documents." }, 409, h);
      const docs = Array.isArray(body.requestedDocuments)
        ? [...new Set(body.requestedDocuments.map((v: unknown) => String(v).trim()).filter((v: string) => v.length >= 2 && v.length <= 120))]
        : [];
      if (!docs.length || docs.length > 20) return respond({ error: "Select between 1 and 20 documents." }, 400, h);
      const tokenValue = newToken();
      const tokenHash = await hashToken(tokenValue);
      const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
      const { error: reqError } = await admin.from("employee_document_requests").upsert({
        application_id: applicant.id, company_id: job.company_id, token_hash: tokenHash, requested_documents: docs,
        expires_at: expiresAt, email_sent_at: null, email_resend_id: null, email_last_error: null,
        created_by: auth.user.id, updated_at: new Date().toISOString(),
      }, { onConflict: "application_id" });
      if (reqError) throw new Error("Could not create document request: " + reqError.message);
      const url = "https://beauzead.com/careers/onboarding/" + tokenValue;
      const listHtml = docs.map(d => "<li style='margin:8px 0'>" + esc(d) + "</li>").join("");
      const html = "<!doctype html><html><body style='margin:0;padding:30px 12px;background:#f6f5f0;font-family:Arial;color:#24231f'><table width='100%'><tr><td align='center'><table width='100%' style='max-width:620px;background:#fff;border:1px solid #e9e5db'><tr><td style='padding:25px 30px;background:#111;color:#fff;font-size:22px;letter-spacing:2px;font-weight:bold'>BEAUZEAD</td></tr><tr><td style='padding:34px 30px'><p style='color:#9a814f;font-weight:bold;letter-spacing:2px;font-size:11px'>PRE-EMPLOYMENT ONBOARDING</p><h1 style='font-size:24px'>Documents required</h1><p>Hello " + esc(applicant.full_name) + ", please securely upload the following documents:</p><ul style='font-size:14px;line-height:1.6'>" + listHtml + "</ul><a href='" + url + "' style='display:inline-block;margin:16px 0;padding:14px 22px;background:#c5a15c;color:#17120a;text-decoration:none;font-weight:bold'>UPLOAD DOCUMENTS</a><p style='font-size:12px;color:#777;line-height:1.6'>This private link expires in 30 days. Do not forward it. No account or sign-in is required.</p><p>Regards,<br><b>Human Resources · BEAUZEAD</b></p></td></tr></table></td></tr></table></body></html>";
      const plain = "Hello " + applicant.full_name + ",\n\nPlease upload these documents:\n" + docs.map(d => "- " + d).join("\n") + "\n\nPrivate upload link (expires in 30 days): " + url + "\n\nNo account or sign-in is required.\n\nRegards,\nHuman Resources · BEAUZEAD";
      try {
        const resendId = await sendEmail(applicant.email, "Documents required for BEAUZEAD onboarding", html, plain);
        await admin.from("employee_document_requests").update({ email_sent_at: new Date().toISOString(), email_resend_id: resendId, email_last_error: null }).eq("application_id", applicant.id);
        return respond({ success: true, emailSent: true, expiresAt, message: "Document upload request sent." }, 200, h);
      } catch (mailError) {
        const reason = mailError instanceof Error ? mailError.message : "Email could not be sent.";
        await admin.from("employee_document_requests").update({ email_last_error: reason }).eq("application_id", applicant.id);
        return respond({ success: false, emailSent: false, error: reason }, 200, h);
      }
    }

    if (action === "finalize_employee") {
      if (applicant.status !== "hired") return respond({ error: "Only hired applicants can become employees." }, 409, h);
      if (applicant.employee_id) {
        const { data: existing } = await admin.from("employees").select("id,employee_code").eq("id", applicant.employee_id).maybeSingle();
        return respond({ success: true, employeeId: existing?.id, employeeCode: existing?.employee_code, alreadyCreated: true }, 200, h);
      }
      const { data: offer } = await admin.from("employee_offers").select("*").eq("application_id", applicant.id).maybeSingle();
      if (!offer || offer.offer_status !== "accepted") return respond({ error: "Record the candidate acceptance before creating the employee record." }, 409, h);
      const { data: existingByOffer } = await admin.from("employees").select("id,employee_code").eq("employee_offer_id", offer.id).maybeSingle();
      if (existingByOffer) {
        const { error: relinkError } = await admin.from("job_applications").update({ employee_id: existingByOffer.id }).eq("id", applicant.id);
        if (relinkError) throw relinkError;
        return respond({ success: true, employeeId: existingByOffer.id, employeeCode: existingByOffer.employee_code, alreadyCreated: true }, 200, h);
      }
      const { data: branch } = await admin.from("branches").select("country_iso2").eq("id", offer.branch_id).maybeSingle();
      const { data: employee, error: employeeError } = await admin.from("employees").insert({
        full_name: applicant.full_name, email: applicant.email, phone: applicant.phone, company_id: offer.company_id,
        branch_id: offer.branch_id, department_id: offer.department_id, country_iso2: branch?.country_iso2 || null,
        job_title: offer.job_title, joining_date: offer.joining_date, compensation_amount: offer.compensation_amount,
        compensation_currency: offer.compensation_currency, compensation_frequency: offer.compensation_frequency,
        employee_offer_id: offer.id, status: "active", created_by: auth.user.id,
      }).select("id,employee_code").single();
      if (employeeError || !employee) throw new Error("Employee record could not be created: " + (employeeError?.message || "unknown error"));
      const { error: linkError } = await admin.from("job_applications").update({ employee_id: employee.id }).eq("id", applicant.id);
      if (linkError) throw new Error("Employee was created (" + employee.employee_code + ") but applicant linkage failed: " + linkError.message);
      return respond({ success: true, employeeId: employee.id, employeeCode: employee.employee_code, message: "Employee record created." }, 200, h);
    }

    return respond({ error: "Unsupported hiring action." }, 400, h);
  } catch (error) {
    console.error("Hiring management failed:", error);
    return respond({ error: error instanceof Error ? error.message : "Could not complete hiring action." }, 500, h);
  }
});