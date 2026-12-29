import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const RESEND_FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") || "";
const RESEND_REPLY_TO = Deno.env.get("RESEND_REPLY_TO_EMAIL") || "";
const ALLOWED_ORIGINS = new Set(["https://beauzead.com", "https://www.beauzead.com"]);
const ALLOWED_STATUSES = new Set(["submitted", "reviewing", "shortlisted", "rejected", "hired"]);
const HR_ROLES = new Set(["super_admin", "company_admin", "hr_manager", "recruiter"]);

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function corsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://beauzead.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function response(payload: Record<string, unknown>, status: number, headers: HeadersInit) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...Object.fromEntries(new Headers(headers)), "Content-Type": "application/json" },
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function messageForStatus(status: string, applicantName: string, jobTitle: string) {
  const greeting = "Hello " + applicantName + ",";
  const role = 'your application for "' + jobTitle + '"';
  switch (status) {
    case "reviewing":
      return {
        subject: "Your BEAUZEAD application is under review",
        text: greeting + "\n\nWe wanted to let you know that " + role + " is now being reviewed by our recruitment team. We will contact you if there is a further update.\n\nThank you,\nBEAUZEAD Recruitment",
        heading: "Your application is under review",
        body: "Our recruitment team is currently reviewing " + role + ". We will contact you when there is a further update.",
      };
    case "shortlisted":
      return {
        subject: "Good news about your BEAUZEAD application",
        text: greeting + "\n\nWe are pleased to let you know that you have been shortlisted for " + role + ". Our recruitment team will contact you with the next steps.\n\nThank you,\nBEAUZEAD Recruitment",
        heading: "You have been shortlisted",
        body: "We are pleased to let you know that you have been shortlisted for " + role + ". Our recruitment team will contact you with the next steps.",
      };
    case "rejected":
      return {
        subject: "Update on your BEAUZEAD application",
        text: greeting + "\n\nThank you for your interest in BEAUZEAD and for taking the time to apply for " + role + ". After careful consideration, we will not be progressing your application on this occasion. We appreciate your interest and wish you every success.\n\nRegards,\nBEAUZEAD Recruitment",
        heading: "An update on your application",
        body: "Thank you for your interest and for taking the time to apply. After careful consideration, we will not be progressing your application on this occasion. We appreciate your interest and wish you every success.",
      };
    case "hired":
      return {
        subject: "Congratulations from BEAUZEAD",
        text: greeting + "\n\nWe are delighted to let you know that your application for " + role + " has been successful. A member of our team will contact you regarding the next steps.\n\nCongratulations,\nBEAUZEAD Recruitment",
        heading: "Congratulations",
        body: "We are delighted to let you know that your application has been successful. A member of our team will contact you regarding the next steps.",
      };
    default:
      return {
        subject: "An update on your BEAUZEAD application",
        text: greeting + "\n\nYour application for " + role + " has been updated. Our recruitment team will contact you if any further information is needed.\n\nThank you,\nBEAUZEAD Recruitment",
        heading: "Your application has been updated",
        body: "Your application status has been updated. Our recruitment team will contact you if any further information is needed.",
      };
  }
}

async function recordEmailResult(
  applicationId: string,
  status: string,
  recipient: string,
  sentBy: string,
  result: "sent" | "failed",
  details: { providerMessageId?: string; errorMessage?: string } = {},
) {
  const sentAt = result === "sent" ? new Date().toISOString() : null;
  const { error: logError } = await admin.from("job_application_email_logs").insert({
    application_id: applicationId,
    recipient_email: recipient,
    status_value: status,
    result,
    provider: "resend",
    provider_message_id: details.providerMessageId || null,
    error_message: details.errorMessage || null,
    sent_by: sentBy,
    sent_at: sentAt,
  });
  if (logError) console.error("Could not save application email log:", logError);

  const { error: appError } = await admin.from("job_applications").update({
    status_email_status: result,
    status_email_for: status,
    status_email_sent_at: sentAt,
    status_email_last_error: details.errorMessage || null,
    status_email_resend_id: details.providerMessageId || null,
  }).eq("id", applicationId);
  if (appError) console.error("Could not update application email state:", appError);
}

async function sendStatusEmail(application: {
  id: string;
  full_name: string;
  email: string;
  status: string;
  job: { id: string; title: string; company: { name: string } | null };
}, sentBy: string) {
  const { subject, text, heading, body } = messageForStatus(
    application.status,
    application.full_name,
    application.job.title,
  );

  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) {
    const reason = "Resend email is not configured. Add RESEND_API_KEY and RESEND_FROM_EMAIL in Supabase Edge Function secrets.";
    await recordEmailResult(application.id, application.status, application.email, sentBy, "failed", { errorMessage: reason });
    return { emailSent: false, error: reason };
  }

  const jobUrl = "https://beauzead.com/careers/" + application.job.id;
  const html = `<!doctype html>
<html><body style="margin:0;padding:32px 12px;background:#f6f5f0;font-family:Arial,Helvetica,sans-serif;color:#24231f">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e9e5db">
<tr><td style="padding:26px 32px;background:#090909;color:#fff;font-size:22px;letter-spacing:2px">BEAUZEAD</td></tr>
<tr><td style="padding:36px 32px">
<p style="margin:0 0 12px;color:#9a814f;font-size:11px;letter-spacing:2px;font-weight:bold">CAREERS · APPLICATION UPDATE</p>
<h1 style="margin:0 0 20px;font-size:25px;line-height:1.3;color:#24231f">${escapeHtml(heading)}</h1>
<p style="font-size:15px;line-height:1.7">Hello ${escapeHtml(application.full_name)},</p>
<p style="font-size:15px;line-height:1.7">${escapeHtml(body)}</p>
<div style="margin:24px 0;padding:16px;background:#f8f6f0;border-left:3px solid #c5a15c">
<div style="color:#8b8069;font-size:10px;letter-spacing:1.4px;text-transform:uppercase">POSITION</div>
<div style="padding-top:7px;font-size:15px;font-weight:bold">${escapeHtml(application.job.title)}</div>
<div style="padding-top:5px;color:#79756d;font-size:12px">${escapeHtml(application.job.company?.name || "BEAUZEAD")}</div>
</div>
<a href="${jobUrl}" style="display:inline-block;padding:13px 19px;background:#c5a15c;color:#17120a;text-decoration:none;font-size:11px;font-weight:bold;letter-spacing:1px">VIEW POSITION</a>
<p style="margin:28px 0 0;color:#777;font-size:12px;line-height:1.6">This is an automated update from the BEAUZEAD recruitment team. Please reply to this email if you need assistance.</p>
</td></tr>
<tr><td style="padding:18px 32px;background:#f8f7f3;color:#8b877e;font-size:11px">BEAUZEAD LTD · Recruitment team</td></tr>
</table></td></tr></table></body></html>`;

  let providerMessageId = "";
  let errorMessage = "";
  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [application.email],
        subject,
        text,
        html,
        ...(RESEND_REPLY_TO ? { reply_to: RESEND_REPLY_TO } : {}),
      }),
    });
    const payload = await resendResponse.json().catch(() => ({}));
    if (!resendResponse.ok) {
      errorMessage = String(payload?.message || payload?.error || "Resend rejected the email request.");
    } else {
      providerMessageId = String(payload?.id || "");
      if (!providerMessageId) errorMessage = "Resend returned no email ID.";
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Could not connect to Resend.";
  }

  if (errorMessage) {
    await recordEmailResult(application.id, application.status, application.email, sentBy, "failed", { errorMessage });
    return { emailSent: false, error: errorMessage };
  }

  await recordEmailResult(application.id, application.status, application.email, sentBy, "sent", { providerMessageId });
  return { emailSent: true, providerMessageId };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return response({ error: "This origin is not allowed." }, 403, headers);
  }
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return response({ error: "Method not allowed." }, 405, headers);

  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return response({ error: "You must sign in to update applications." }, 401, headers);

    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) {
      return response({ error: "Your admin session is invalid. Please sign in again." }, 401, headers);
    }
    const user = authData.user;
    const { data: profile, error: profileError } = await admin
      .from("user_profiles")
      .select("id,role_code,company_id,is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active || !HR_ROLES.has(profile.role_code)) {
      return response({ error: "You are not authorised to update job applications." }, 403, headers);
    }

    const body = await request.json();
    const action = String(body.action || "update");
    const applicationId = String(body.applicationId || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(applicationId)) {
      return response({ error: "Invalid application reference." }, 400, headers);
    }

    const { data: application, error: applicationError } = await admin
      .from("job_applications")
      .select("id,job_id,full_name,email,status,internal_notes,job:jobs!job_applications_job_id_fkey(id,title,company_id,company:companies(name))")
      .eq("id", applicationId)
      .maybeSingle();

    if (applicationError || !application || !application.job) {
      return response({ error: "Application not found." }, 404, headers);
    }

    const job = application.job as { id: string; title: string; company_id: string; company: { name: string } | null };
    if (
      profile.role_code !== "super_admin" &&
      !(["company_admin", "hr_manager", "recruiter"].includes(profile.role_code) &&
        (!profile.company_id || profile.company_id === job.company_id))
    ) {
      return response({ error: "You cannot manage applicants for this company." }, 403, headers);
    }

    let shouldSendEmail = action === "resend";
    let updatedApplication = application;

    if (action === "update") {
      const requestedStatus = String(body.status || application.status);
      if (!ALLOWED_STATUSES.has(requestedStatus)) {
        return response({ error: "Invalid application status." }, 400, headers);
      }
      const notes = body.internalNotes == null ? null : String(body.internalNotes).trim();
      if (notes && notes.length > 5000) {
        return response({ error: "Internal notes cannot exceed 5,000 characters." }, 400, headers);
      }

      const statusChanged = requestedStatus !== application.status;
      const updatePayload: Record<string, unknown> = {
        internal_notes: notes || null,
      };
      if (statusChanged) {
        updatePayload.status = requestedStatus;
        updatePayload.reviewed_at = new Date().toISOString();
        updatePayload.reviewed_by = user.id;
        updatePayload.status_email_status = "not_sent";
        updatePayload.status_email_for = requestedStatus;
        updatePayload.status_email_last_error = null;
        updatePayload.status_email_resend_id = null;
        updatePayload.status_email_sent_at = null;
      }

      const { data, error } = await admin
        .from("job_applications")
        .update(updatePayload)
        .eq("id", application.id)
        .select("id,job_id,full_name,email,status,internal_notes,job:jobs!job_applications_job_id_fkey(id,title,company_id,company:companies(name))")
        .single();

      if (error) return response({ error: "Could not save the application review." }, 500, headers);
      updatedApplication = data;
      shouldSendEmail = statusChanged;
    } else if (action !== "resend") {
      return response({ error: "Unsupported application action." }, 400, headers);
    }

    if (!shouldSendEmail) {
      return response({
        success: true,
        status: updatedApplication.status,
        emailSent: null,
        message: "Review saved. No status email was needed because the status did not change.",
      }, 200, headers);
    }

    const emailResult = await sendStatusEmail(updatedApplication as typeof application, user.id);
    return response({
      success: true,
      status: updatedApplication.status,
      emailSent: emailResult.emailSent,
      emailError: emailResult.emailSent ? null : emailResult.error,
      message: emailResult.emailSent
        ? "Application updated and applicant email sent."
        : "Application updated, but the status email could not be sent.",
    }, 200, headers);
  } catch (error) {
    console.error("Application status update failed:", error);
    return response({ error: "Could not process the application update. Please try again." }, 500, headers);
  }
});
