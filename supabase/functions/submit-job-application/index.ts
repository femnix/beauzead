import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://beauzead.com",
  "https://www.beauzead.com",
]);

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function corsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://beauzead.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function jsonResponse(payload: Record<string, unknown>, status: number, headers: HeadersInit) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...Object.fromEntries(new Headers(headers)), "Content-Type": "application/json" },
  });
}

function validEmail(value: string) {
  return value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 &&
    /^[+()\-\s.\d]+$/.test(value);
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function validateFile(file: File, extension: string, mimeType: string) {
  if (file.size < 1 || file.size > MAX_FILE_BYTES) {
    throw new Error("Your CV must be 5 MB or smaller.");
  }
  if (MIME_BY_EXTENSION[extension] !== mimeType || file.type !== mimeType) {
    throw new Error("Upload your CV as a PDF, DOC or DOCX file.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const startsWith = (...signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);

  if (extension === "pdf" && new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
    throw new Error("The uploaded file does not appear to be a valid PDF.");
  }

  if (extension === "doc" && !startsWith(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) {
    throw new Error("The uploaded file does not appear to be a valid Word document.");
  }

  if (extension === "docx") {
    const zipSignature = startsWith(0x50, 0x4b, 0x03, 0x04) ||
      startsWith(0x50, 0x4b, 0x05, 0x06) ||
      startsWith(0x50, 0x4b, 0x07, 0x08);
    const archiveText = new TextDecoder("latin1").decode(bytes);
    if (!zipSignature || !archiveText.includes("word/document.xml")) {
      throw new Error("The uploaded file does not appear to be a valid DOCX document.");
    }
  }

  return bytes;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return jsonResponse({ error: "This origin is not allowed to submit applications." }, 403, headers);
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, headers);
  }

  try {
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > MAX_FILE_BYTES + 64 * 1024) {
      return jsonResponse({ error: "The application upload is too large." }, 413, headers);
    }

    const form = await request.formData();
    // Honeypot: return a normal success response without storing bot submissions.
    if (String(form.get("website") || "").trim()) {
      return jsonResponse({ success: true, reference: crypto.randomUUID() }, 200, headers);
    }

    const jobId = String(form.get("jobId") || "").trim();
    const fullName = String(form.get("fullName") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const phone = String(form.get("phone") || "").trim();
    const cv = form.get("cv");

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobId)) {
      return jsonResponse({ error: "The selected vacancy is invalid." }, 400, headers);
    }
    if (fullName.length < 2 || fullName.length > 120) {
      return jsonResponse({ error: "Enter your full name (2–120 characters)." }, 400, headers);
    }
    if (!validEmail(email)) {
      return jsonResponse({ error: "Enter a valid email address." }, 400, headers);
    }
    if (phone.length > 30 || !validPhone(phone)) {
      return jsonResponse({ error: "Enter a valid contact number, including country code." }, 400, headers);
    }
    if (!(cv instanceof File)) {
      return jsonResponse({ error: "Please attach your CV." }, 400, headers);
    }

    const originalName = cv.name.split(/[\\/]/).pop() || "cv";
    const extension = originalName.split(".").pop()?.toLowerCase() || "";
    if (!Object.hasOwn(MIME_BY_EXTENSION, extension)) {
      return jsonResponse({ error: "Upload your CV as a PDF, DOC or DOCX file." }, 400, headers);
    }

    let bytes: Uint8Array;
    try {
      bytes = await validateFile(cv, extension, MIME_BY_EXTENSION[extension]);
    } catch (error) {
      return jsonResponse({ error: error instanceof Error ? error.message : "Invalid CV file." }, 400, headers);
    }

    const { data: job, error: jobError } = await supabase
      .from("public_careers_jobs")
      .select("id,title")
      .eq("id", jobId)
      .maybeSingle();

    if (jobError) {
      console.error("Could not validate vacancy:", jobError);
      return jsonResponse({ error: "We couldn't verify this vacancy. Please try again." }, 500, headers);
    }
    if (!job) {
      return jsonResponse({ error: "This vacancy has closed or is no longer accepting applications." }, 410, headers);
    }

    const clientIp = request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (!clientIp) {
      return jsonResponse({ error: "We couldn't verify this request. Please refresh and try again." }, 400, headers);
    }
    const ipHash = await sha256Hex(SERVICE_ROLE_KEY + "|" + clientIp);
    const { data: rate, error: rateError } = await supabase.rpc(
      "consume_job_application_rate_limit",
      { p_ip_hash: ipHash },
    );

    if (rateError) {
      console.error("Application rate-limit check failed:", rateError);
      return jsonResponse({ error: "We couldn't process this application right now. Please try again." }, 500, headers);
    }
    if (!rate?.allowed) {
      const retryAfter = Number(rate?.retry_after_seconds || 3600);
      return jsonResponse(
        { error: "Too many applications have been submitted from this network. Please try again later." },
        429,
        { ...headers, "Retry-After": String(retryAfter) },
      );
    }

    const applicationId = crypto.randomUUID();
    const fileId = crypto.randomUUID();
    const safeOriginalName = originalName
      .replace(/[^a-zA-Z0-9._ -]/g, "_")
      .slice(0, 180) || "cv." + extension;
    const storagePath = applicationId + "/" + fileId + "." + extension;
    const bucket = supabase.storage.from("job-application-cvs");

    const { error: uploadError } = await bucket.upload(storagePath, bytes, {
      contentType: MIME_BY_EXTENSION[extension],
      cacheControl: "3600",
      upsert: false,
    });
    if (uploadError) {
      console.error("CV upload failed:", uploadError);
      return jsonResponse({ error: "Your CV couldn't be uploaded. Please try again." }, 500, headers);
    }

    const { error: insertError } = await supabase
      .from("job_applications")
      .insert({
        id: applicationId,
        job_id: jobId,
        full_name: fullName,
        email,
        phone,
        cv_path: storagePath,
        cv_file_name: safeOriginalName,
        cv_content_type: MIME_BY_EXTENSION[extension],
        cv_size_bytes: cv.size,
      });

    if (insertError) {
      await bucket.remove([storagePath]);
      if (insertError.code === "23505") {
        return jsonResponse({ error: "An application from this email address has already been submitted for this vacancy." }, 409, headers);
      }
      console.error("Application record insert failed:", insertError);
      return jsonResponse({ error: "Your application couldn't be saved. Please try again." }, 500, headers);
    }

    return jsonResponse({
      success: true,
      reference: applicationId.slice(0, 8).toUpperCase(),
      message: "Your application has been submitted successfully.",
    }, 201, headers);
  } catch (error) {
    console.error("Unexpected application submission error:", error);
    return jsonResponse({ error: "Something went wrong while submitting your application. Please try again." }, 500, headers);
  }
});
