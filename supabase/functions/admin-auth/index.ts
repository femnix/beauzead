import { createClient } from "npm:@supabase/supabase-js@2";

const normaliseUserId = (value: unknown) =>
  typeof value === "string" ? value.trim().toUpperCase() : "";

const validUserId = (value: string) =>
  /^[A-Z0-9][A-Z0-9._-]{2,39}$/.test(value);

function constantTimeEqual(a: string, b: string) {
  const encoder = new TextEncoder();
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getAdminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const secretMap = Deno.env.get("SUPABASE_SECRET_KEYS");
  const legacySecret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  let secretKey = legacySecret || "";

  if (secretMap) {
    try {
      const parsed = JSON.parse(secretMap);
      secretKey = parsed.default || secretKey;
    } catch {
      throw new Error("Supabase server key configuration is invalid.");
    }
  }

  if (!url || !secretKey) throw new Error("Supabase server configuration is incomplete.");
  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}


function getPublicAuthClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const keyMap = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const legacyAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  let publishableKey = legacyAnonKey || "";

  if (keyMap) {
    try {
      const parsed = JSON.parse(keyMap);
      publishableKey = parsed.default || publishableKey;
    } catch {
      throw new Error("Supabase publishable key configuration is invalid.");
    }
  }

  if (!url || !publishableKey) throw new Error("Supabase public Auth configuration is incomplete.");
  return createClient(url, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function bootstrapStatus(admin: ReturnType<typeof createClient>) {
  const { data, error } = await admin
    .from("admin_bootstrap_state")
    .select("completed_at, claimed_until")
    .eq("singleton", true)
    .maybeSingle();
  if (error) throw error;
  const configured = Boolean(Deno.env.get("BEAUZEAD_ADMIN_BOOTSTRAP_KEY"));
  return {
    initialized: Boolean(data?.completed_at),
    setupAvailable: configured && !data?.completed_at,
    setupSecretConfigured: configured,
  };
}

Deno.serve(async (request: Request) => {
  const allowedOrigins = new Set([
    "https://beauzead.com",
    "https://www.beauzead.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
  const requestOrigin = request.headers.get("origin") || "";
  const corsHeaders = {
    "Access-Control-Allow-Origin": allowedOrigins.has(requestOrigin) ? requestOrigin : "https://beauzead.com",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
  const json = (body: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: corsHeaders });

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  let admin: ReturnType<typeof createClient>;
  try {
    admin = getAdminClient();
  } catch (error) {
    console.error("Admin auth configuration error:", error);
    return json({ error: "Authentication service is not configured." }, 503);
  }

  const action = typeof body.action === "string" ? body.action : "";

  try {
    if (action === "bootstrap-status") {
      return json(await bootstrapStatus(admin));
    }

    if (action === "bootstrap") {
      const bootstrapIp = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
      const bootstrapIpHash = await sha256(`bootstrap-ip:${bootstrapIp}`);
      const bootstrapLimit = await admin.rpc("consume_login_limit", {
        p_key_hash: bootstrapIpHash,
        p_max_attempts: 10,
        p_window_minutes: 15,
      });
      if (bootstrapLimit.error) throw bootstrapLimit.error;
      if (!bootstrapLimit.data) return json({ error: "Too many setup attempts. Please try again later." }, 429);

      const setupKey = typeof body.setupKey === "string" ? body.setupKey : "";
      const expectedKey = Deno.env.get("BEAUZEAD_ADMIN_BOOTSTRAP_KEY") || "";
      if (!expectedKey || !constantTimeEqual(setupKey, expectedKey)) {
        return json({ error: "Invalid setup credentials." }, 401);
      }

      const userId = normaliseUserId(body.userId);
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!validUserId(userId) || fullName.length < 2 || fullName.length > 100 || password.length < 14 || password.length > 128) {
        return json({ error: "Enter a valid User ID, full name and a password of at least 14 characters." }, 400);
      }

      const status = await bootstrapStatus(admin);
      if (status.initialized) return json({ error: "Administrator setup has already been completed." }, 409);
      const claimToken = crypto.randomUUID();
      const { data: claimed, error: claimError } = await admin.rpc("claim_admin_bootstrap", { p_claim_token: claimToken });
      if (claimError) throw claimError;
      if (!claimed) return json({ error: "Administrator setup is already claimed or completed. Try again later." }, 409);

      const authEmail = `${userId.toLowerCase()}@users.beauzead.com`;
      let createdUserId: string | null = null;
      try {
        const { data: parentCompany, error: parentCompanyError } = await admin
          .from("companies")
          .select("id")
          .eq("slug", "beauzead-ltd")
          .eq("entity_type", "parent")
          .eq("status", "active")
          .maybeSingle();
        if (parentCompanyError) throw parentCompanyError;
        if (!parentCompany) throw new Error("BEAUZEAD LTD parent company is not configured.");

        const { data: headOffice, error: headOfficeError } = await admin
          .from("branches")
          .select("id")
          .eq("company_id", parentCompany.id)
          .eq("is_head_office", true)
          .eq("status", "active")
          .maybeSingle();
        if (headOfficeError) throw headOfficeError;
        if (!headOffice) throw new Error("An active BEAUZEAD LTD Head Office branch is required before creating a Super Admin.");

        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email: authEmail,
          password,
          email_confirm: true,
          user_metadata: { display_name: fullName },
          app_metadata: { role_code: "super_admin" },
        });
        if (createError) throw createError;
        createdUserId = created.user.id;

        const { error: profileError } = await admin.from("user_profiles").insert({
          id: createdUserId,
          user_id: userId,
          auth_email: authEmail,
          full_name: fullName,
          role_code: "super_admin",
          company_id: parentCompany.id,
          branch_id: headOffice.id,
          is_active: true,
        });
        if (profileError) throw profileError;

        const { data: completed, error: completeError } = await admin.rpc("complete_admin_bootstrap", {
          p_claim_token: claimToken,
          p_auth_user_id: createdUserId,
        });
        if (completeError) throw completeError;
        if (!completed) throw new Error("Could not finalise administrator setup.");

        await admin.from("audit_events").insert({
          actor_id: createdUserId,
          action: "initial_super_admin_created",
          target_type: "user_profile",
          target_id: createdUserId,
          details: { user_id: userId },
        });

        return json({ success: true, userId, message: "Administrator account created. Sign in using your User ID and password." }, 201);
      } catch (error) {
        if (createdUserId) {
          await admin.from("user_profiles").delete().eq("id", createdUserId);
          await admin.auth.admin.deleteUser(createdUserId);
        }
        await admin.rpc("release_admin_bootstrap", { p_claim_token: claimToken });
        throw error;
      }
    }

    if (action === "login") {
      const userId = normaliseUserId(body.userId);
      const password = typeof body.password === "string" ? body.password : "";
      const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
      const userHash = await sha256(`uid:${userId || "missing"}`);
      const ipHash = await sha256(`ip:${ip}`);

      const [userLimit, ipLimit] = await Promise.all([
        admin.rpc("consume_login_limit", { p_key_hash: userHash, p_max_attempts: 10, p_window_minutes: 15 }),
        admin.rpc("consume_login_limit", { p_key_hash: ipHash, p_max_attempts: 30, p_window_minutes: 15 }),
      ]);
      if (userLimit.error || ipLimit.error) throw userLimit.error || ipLimit.error;
      if (!userLimit.data || !ipLimit.data) {
        return json({ error: "Too many sign-in attempts. Please try again in 15 minutes." }, 429);
      }
      if (!validUserId(userId) || !password || password.length > 128) {
        return json({ error: "Invalid User ID or password." }, 401);
      }

      const { data: profile, error: profileError } = await admin
        .from("user_profiles")
        .select("id, auth_email, role_code, is_active")
        .eq("user_id_normalized", userId)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!profile || !profile.is_active) {
        return json({ error: "Invalid User ID or password." }, 401);
      }

      const authClient = getPublicAuthClient();
      const { data: signedIn, error: signInError } = await authClient.auth.signInWithPassword({
        email: profile.auth_email,
        password,
      });
      if (signInError || !signedIn.session) {
        return json({ error: "Invalid User ID or password." }, 401);
      }

      await admin.rpc("reset_login_limit", { p_key_hash: userHash });
      await admin.from("user_profiles").update({ last_login_at: new Date().toISOString() }).eq("id", profile.id);
      await admin.from("audit_events").insert({
        actor_id: profile.id,
        action: "user_signed_in",
        target_type: "user_profile",
        target_id: profile.id,
        details: { role_code: profile.role_code },
      });

      return json({
        success: true,
        session: {
          access_token: signedIn.session.access_token,
          refresh_token: signedIn.session.refresh_token,
          expires_at: signedIn.session.expires_at,
          expires_in: signedIn.session.expires_in,
          token_type: signedIn.session.token_type,
        },
        profile: { id: profile.id, role_code: profile.role_code },
      });
    }

    return json({ error: "Unknown authentication action." }, 400);
  } catch (error) {
    console.error("Admin auth request failed:", error);
    return json({ error: "The authentication request could not be completed." }, 500);
  }
});
