import { createClient } from "npm:@supabase/supabase-js@2";
import { compare, hash } from "npm:bcryptjs@3.0.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":
    "GET, POST, DELETE, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

/**
 * Gets the Supabase server-side secret key.
 * New Supabase projects expose SUPABASE_SECRET_KEYS.
 * SUPABASE_SERVICE_ROLE_KEY is kept as a legacy fallback.
 */
function getServerKey(): string {
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");

  if (secretKeysRaw) {
    try {
      const secretKeys = JSON.parse(secretKeysRaw);

      if (secretKeys?.default) {
        return secretKeys.default;
      }
    } catch {
      console.error("Failed to parse SUPABASE_SECRET_KEYS");
    }
  }

  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (legacyKey) {
    return legacyKey;
  }

  throw new Error("No Supabase server secret key is available.");
}

function createAdminClient() {
  const url = Deno.env.get("SUPABASE_URL");

  if (!url) {
    throw new Error("SUPABASE_URL is missing.");
  }

  return createClient(url, getServerKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Robustly extracts the route after /verify-admin.
 *
 * Handles:
 *   /verify-admin
 *   /verify-admin/
 *   /verify-admin/init
 *   /verify-admin/validate
 *   /functions/v1/verify-admin/init
 */
function getPath(req: Request): string {
  const pathname = new URL(req.url).pathname;

  const marker = "/verify-admin";

  const index = pathname.indexOf(marker);

  if (index === -1) {
    return "";
  }

  let path = pathname.slice(index + marker.length);

  path = path.replace(/^\/+/, "").replace(/\/+$/, "");

  return path;
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();

    if (!body || typeof body !== "object") {
      return {};
    }

    return body as Record<string, unknown>;
  } catch {
    return {};
  }
}

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function validPassword(password: unknown): password is string {
  return (
    typeof password === "string" &&
    password.length >= 1 &&
    password.length <= 128
  );
}

async function getValidSession(
  supabase: ReturnType<typeof createAdminClient>,
  token: unknown,
) {
  if (typeof token !== "string" || !token) {
    return null;
  }

  const { data, error } = await supabase
    .from("admin_sessions")
    .select("token, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  if (new Date(data.expires_at).getTime() <= Date.now()) {
    await supabase
      .from("admin_sessions")
      .delete()
      .eq("token", token);

    return null;
  }

  return data;
}

const ALLOWED_TABLES = [
  "projects",
  "skills",
  "portfolio_stats",
  "contact_info",
  "social_links",
  "site_settings",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  try {
    const path = getPath(req);

    console.log(`verify-admin request: ${req.method} /${path}`);

    const supabase = createAdminClient();

    // ---------------------------------------------------------
    // HEALTH CHECK
    // GET /verify-admin/health
    // ---------------------------------------------------------
    if (path === "health" && req.method === "GET") {
      return json({
        success: true,
        function: "verify-admin",
        status: "healthy",
      });
    }

    // ---------------------------------------------------------
    // INITIALIZE ADMIN PASSWORD
    // POST /verify-admin/init
    // ---------------------------------------------------------
    if (path === "init" && req.method === "POST") {
      const body = await readJson(req);

      const suppliedSecret = body.secret;

      const bootstrapSecret =
        Deno.env.get("ADMIN_BOOTSTRAP_SECRET");

      if (
        !bootstrapSecret ||
        typeof suppliedSecret !== "string" ||
        suppliedSecret !== bootstrapSecret
      ) {
        return json(
          { error: "Forbidden" },
          403,
        );
      }

      const initialPassword =
        Deno.env.get("ADMIN_INITIAL_PASSWORD");

      if (!validPassword(initialPassword)) {
        return json(
          { error: "ADMIN_INITIAL_PASSWORD is not configured." },
          500,
        );
      }

      const passwordHash = await hash(initialPassword, 12);

      // Normalize the table: remove every existing 'admin' row (duplicates
      // from repeated schema runs break .maybeSingle()) and insert exactly
      // one fresh credential.
      await supabase
        .from("admin_credentials")
        .delete()
        .eq("username", "admin");

      const { error } = await supabase
        .from("admin_credentials")
        .insert({
          username: "admin",
          pwd_hash: passwordHash,
        });

      if (error) {
        console.error("Admin initialization failed:", error);

        return json(
          { error: "Failed to initialize admin password." },
          500,
        );
      }

      return json({
        success: true,
        message: "Admin password initialized successfully.",
      });
    }

    // ---------------------------------------------------------
    // ADMIN LOGIN
    // POST /verify-admin
    // ---------------------------------------------------------
    if (path === "" && req.method === "POST") {
      const body = await readJson(req);

      const password = body.password;

      if (!validPassword(password)) {
        return json(
          { error: "Invalid request." },
          400,
        );
      }

      // Deliberately not .maybeSingle(): legacy databases may hold
      // duplicate 'admin' rows, which would make maybeSingle throw.
      const { data, error } = await supabase
        .from("admin_credentials")
        .select("pwd_hash")
        .eq("username", "admin")
        .order("id")
        .limit(1);

      if (error || !data?.length || !data[0]?.pwd_hash) {
        console.error("Admin credential lookup failed:", error);

        return json(
          { error: "Auth failed." },
          401,
        );
      }

      const passwordMatches = await compare(
        password,
        data[0].pwd_hash,
      );

      if (!passwordMatches) {
        return json(
          { error: "Incorrect password." },
          401,
        );
      }

      const token = generateToken();

      const expiresAt = new Date(
        Date.now() + 8 * 60 * 60 * 1000,
      ).toISOString();

      const { error: sessionError } = await supabase
        .from("admin_sessions")
        .insert({
          token,
          expires_at: expiresAt,
        });

      if (sessionError) {
        console.error(
          "Session creation failed:",
          sessionError,
        );

        return json(
          { error: "Session creation failed." },
          500,
        );
      }

      return json({
        token,
        expires_at: expiresAt,
      });
    }

    // ---------------------------------------------------------
    // VALIDATE SESSION
    // POST /verify-admin/validate
    // ---------------------------------------------------------
    if (path === "validate" && req.method === "POST") {
      const body = await readJson(req);

      const session = await getValidSession(
        supabase,
        body.token,
      );

      return json({
        valid: !!session,
      });
    }

    // ---------------------------------------------------------
    // LOGOUT
    // POST /verify-admin/logout
    // DELETE /verify-admin/:token
    // ---------------------------------------------------------
    if (path === "logout" && req.method === "POST") {
      const body = await readJson(req);

      if (typeof body.token === "string") {
        await supabase
          .from("admin_sessions")
          .delete()
          .eq("token", body.token);
      }

      return json({
        success: true,
      });
    }

    if (
      path.startsWith("logout/") &&
      req.method === "DELETE"
    ) {
      const token = decodeURIComponent(
        path.substring("logout/".length),
      );

      await supabase
        .from("admin_sessions")
        .delete()
        .eq("token", token);

      return json({
        success: true,
      });
    }

    // ---------------------------------------------------------
    // CHANGE PASSWORD
    // POST /verify-admin/change
    // ---------------------------------------------------------
    if (path === "change" && req.method === "POST") {
      const body = await readJson(req);

      const token = body.token;
      const newPassword = body.newPassword;

      const session = await getValidSession(
        supabase,
        token,
      );

      if (!session) {
        return json(
          { error: "Unauthorized." },
          401,
        );
      }

      if (!validPassword(newPassword)) {
        return json(
          { error: "Invalid password." },
          400,
        );
      }

      const passwordHash = await hash(
        newPassword,
        12,
      );

      const { error } = await supabase
        .from("admin_credentials")
        .update({
          pwd_hash: passwordHash,
        })
        .eq("username", "admin");

      if (error) {
        console.error(
          "Password change failed:",
          error,
        );

        return json(
          { error: "Password change failed." },
          500,
        );
      }

      // Invalidate all existing sessions after password change.
      await supabase
        .from("admin_sessions")
        .delete()
        .neq("token", "");

      return json({
        success: true,
        message:
          "Password changed successfully. Please log in again.",
      });
    }

    // ---------------------------------------------------------
    // GENERIC ADMIN WRITE
    // POST /verify-admin/write
    // ---------------------------------------------------------
    if (path === "write" && req.method === "POST") {
      const body = await readJson(req);

      const session = await getValidSession(
        supabase,
        body.token,
      );

      if (!session) {
        return json(
          { error: "Unauthorized." },
          401,
        );
      }

      const table = body.table;
      const operation = body.operation;
      const payload = body.data;
      const id = body.id;
      const filters = body.filters;

      if (
        typeof table !== "string" ||
        !ALLOWED_TABLES.includes(table)
      ) {
        return json(
          { error: "Forbidden table." },
          403,
        );
      }

      if (typeof operation !== "string") {
        return json(
          { error: "Invalid operation." },
          400,
        );
      }

      let result;

      if (operation === "insert") {
        result = await supabase
          .from(table)
          .insert(payload)
          .select();
      }

      else if (operation === "update") {
        let query = supabase
          .from(table)
          .update(payload);

        if (id !== undefined && id !== null) {
          query = query.eq("id", id);
        }

        if (
          filters &&
          typeof filters === "object" &&
          !Array.isArray(filters)
        ) {
          for (const [column, value] of Object.entries(
            filters as Record<string, unknown>,
          )) {
            query = query.eq(column, value);
          }
        }

        result = await query.select();
      }

      else if (operation === "delete") {
        let query = supabase
          .from(table)
          .delete();

        if (id !== undefined && id !== null) {
          query = query.eq("id", id);
        }

        if (
          filters &&
          typeof filters === "object" &&
          !Array.isArray(filters)
        ) {
          for (const [column, value] of Object.entries(
            filters as Record<string, unknown>,
          )) {
            query = query.eq(column, value);
          }
        }

        result = await query.select();
      }

      else if (operation === "upsert") {
        result = await supabase
          .from(table)
          .upsert(payload)
          .select();
      }

      else {
        return json(
          { error: "Invalid operation." },
          400,
        );
      }

      if (result.error) {
        console.error(
          "Database write failed:",
          result.error,
        );

        return json(
          { error: result.error.message },
          500,
        );
      }

      return json({
        data: result.data,
      });
    }

    // ---------------------------------------------------------
    // GENERIC ADMIN READ (includes hidden/disabled rows)
    // POST /verify-admin/read  { token, table }
    // ---------------------------------------------------------
    if (path === "read" && req.method === "POST") {
      const body = await readJson(req);

      const session = await getValidSession(
        supabase,
        body.token,
      );

      if (!session) {
        return json(
          { error: "Unauthorized." },
          401,
        );
      }

      const table = body.table;

      if (
        typeof table !== "string" ||
        !ALLOWED_TABLES.includes(table)
      ) {
        return json(
          { error: "Forbidden table." },
          403,
        );
      }

      // Full read with the service role — RLS row filters
      // (enabled/visible) must not hide rows from the admin.
      const result = await supabase
        .from(table)
        .select("*");

      if (result.error) {
        console.error(
          "Database read failed:",
          result.error,
        );

        return json(
          { error: result.error.message },
          500,
        );
      }

      return json({
        data: result.data,
      });
    }

    // ---------------------------------------------------------
    // NOT FOUND
    // ---------------------------------------------------------
    return json(
      {
        error: "Not found",
        path,
        method: req.method,
      },
      404,
    );
  } catch (error) {
    console.error("verify-admin error:", error);

    return json(
      {
        error: "Internal server error.",
      },
      500,
    );
  }
});