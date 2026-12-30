import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "employee-onboarding-documents";
const ORIGINS = new Set(["https://beauzead.com", "https://www.beauzead.com"]);
const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const ALLOWED_TYPES = new Set([
  "application/pdf", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg", "image/png",
]);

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
async function hashToken(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

function hasPrefix(bytes: Uint8Array, expected: number[]) {
  return expected.every((value, index) => bytes[index] === value);
}
function validSignature(type: string, bytes: Uint8Array) {
  if (type === "application/pdf") return new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-";
  if (type === "application/msword") return hasPrefix(bytes, [0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]);
  if (type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return hasPrefix(bytes, [0x50,0x4b,0x03,0x04]);
  if (type === "image/jpeg") return hasPrefix(bytes, [0xff,0xd8,0xff]);
  if (type === "image/png") return hasPrefix(bytes, [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  return false;
}

function safeName(name: string) {
  const leaf = name.split(/[\\/]/).pop() || "document";
  return leaf.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 150) || "document";
}
async function loadRequest(token: string) {
  if (!/^[0-9a-f]{64}$/i.test(token)) return { error: "This upload link is invalid." } as const;
  const tokenHash = await hashToken(token);
  const { data: request, error } = await admin.from("employee_document_requests")
    .select("id,application_id,company_id,requested_documents,expires_at")
    .eq("token_hash", tokenHash).maybeSingle();
  if (error || !request) return { error: "This upload link is invalid or has expired." } as const;
  if (new Date(request.expires_at).getTime() <= Date.now()) return { error: "This upload link has expired. Please contact Human Resources for a new link." } as const;
  const { data: applicant } = await admin.from("job_applications")
    .select("id,full_name,status,job:jobs!job_applications_job_id_fkey(title,company:companies(name))")
    .eq("id", request.application_id).maybeSingle();
  if (!applicant || applicant.status !== "hired") return { error: "This onboarding request is no longer available." } as const;
  return { request, applicant } as const;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const h = cors(origin);
  if (origin && !ORIGINS.has(origin)) return respond({ error: "Origin not allowed." }, 403, h);
  if (request.method === "OPTIONS") return new Response("ok", { headers: h });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405, h);

  try {
    let action = "";
    let token = "";
    let documentType = "";
    let file: File | null = null;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      action = String(form.get("action") || "upload");
      token = String(form.get("token") || "");
      documentType = String(form.get("documentType") || "");
      const candidateFile = form.get("file");
      if (candidateFile instanceof File) file = candidateFile;
    } else {
      const body = await request.json();
      action = String(body.action || "get");
      token = String(body.token || "");
    }

    const loaded = await loadRequest(token);
    if ("error" in loaded) return respond({ error: loaded.error }, 410, h);
    const { request: docRequest, applicant } = loaded;

    if (action === "get") {
      const { data: documents, error } = await admin.from("employee_documents")
        .select("id,document_type,file_name,review_status,review_notes,uploaded_at")
        .eq("request_id", docRequest.id).order("uploaded_at", { ascending: false });
      if (error) throw error;
      const job = applicant.job as { title: string; company: { name: string } | null } | null;
      return respond({
        success: true,
        applicant: { name: applicant.full_name, company: job?.company?.name || "BEAUZEAD", position: job?.title || "Position" },
        requestedDocuments: docRequest.requested_documents,
        documents: documents || [],
        expiresAt: docRequest.expires_at,
      }, 200, h);
    }

    if (action === "upload") {
      if (!file || file.size < 1 || file.size > 8388608) return respond({ error: "Choose a file smaller than 8 MB." }, 400, h);
      if (!ALLOWED_TYPES.has(file.type)) return respond({ error: "Only PDF, DOC, DOCX, JPG and PNG files are accepted." }, 400, h);
      if (!docRequest.requested_documents.includes(documentType)) return respond({ error: "This document was not requested by Human Resources." }, 403, h);
      const fileName = safeName(file.name);
      const path = docRequest.company_id + "/" + docRequest.application_id + "/" + crypto.randomUUID() + "-" + fileName;
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!validSignature(file.type, bytes)) return respond({ error: "The file content does not match its declared type. Please choose a valid document." }, 400, h);
      const { error: uploadError } = await admin.storage.from(BUCKET).upload(path, bytes, {
        contentType: file.type, upsert: false, cacheControl: "0",
      });
      if (uploadError) throw new Error("File upload failed: " + uploadError.message);
      const { data: saved, error: saveError } = await admin.from("employee_documents").insert({
        request_id: docRequest.id, application_id: docRequest.application_id, company_id: docRequest.company_id,
        document_type: documentType, storage_path: path, file_name: fileName,
        content_type: file.type, size_bytes: file.size, review_status: "pending",
      }).select("id,document_type,file_name,review_status,uploaded_at").single();
      if (saveError) {
        await admin.storage.from(BUCKET).remove([path]);
        throw new Error("File was uploaded but could not be recorded. Please try again.");
      }
      return respond({ success: true, document: saved, message: "Document uploaded securely." }, 200, h);
    }

    return respond({ error: "Unsupported onboarding action." }, 400, h);
  } catch (error) {
    console.error("Public onboarding upload failed:", error);
    return respond({ error: error instanceof Error ? error.message : "Could not process your document." }, 500, h);
  }
});