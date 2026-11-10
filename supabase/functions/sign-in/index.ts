import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const ZORVIQUE_ID_PATTERN = /^ZV-[A-Z0-9]{8}$/;
const PAGE_SIZE = 1000;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const serviceClient = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

async function findUserIdByIdentifier(
  admin: ReturnType<typeof serviceClient>,
  identifier: string
): Promise<string | null> {
  const zorviqueId = identifier.toUpperCase();
  const username = identifier.toLowerCase();

  if (ZORVIQUE_ID_PATTERN.test(zorviqueId)) {
    const { data, error } = await admin
      .from("profiles")
      .select("id")
      .eq("zorvique_id", zorviqueId)
      .maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
  }

  if (USERNAME_PATTERN.test(username)) {
    const { data, error } = await admin
      .from("profiles")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (error) throw error;
    if (data) return data.id;
  }

  return null;
}

async function findEmailInAuth(admin: ReturnType<typeof serviceClient>, email: string): Promise<string | null> {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match.email ?? email;
    if (data.users.length < PAGE_SIZE) return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

    const body = (await req.json().catch(() => null)) as { identifier?: unknown; password?: unknown } | null;
    const identifier = typeof body?.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!identifier || identifier.length > 320 || !password || password.length > 72) {
      return json({ error: "invalid_request" }, 400);
    }

    const admin = serviceClient();
    let email: string | null = null;

    if (EMAIL_PATTERN.test(identifier)) {
      email = await findEmailInAuth(admin, identifier.toLowerCase());
    } else {
      const userId = await findUserIdByIdentifier(admin, identifier);
      if (userId) {
        const { data, error } = await admin.auth.admin.getUserById(userId);
        if (error) throw error;
        email = data.user.email ?? null;
      }
    }

    if (!email) return json({ error: "account_not_found" }, 404);

    const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await anon.auth.signInWithPassword({ email, password });

    if (error) {
      if (error.code === "email_not_confirmed") return json({ error: "email_not_confirmed" }, 403);
      if (error.code === "invalid_credentials") return json({ error: "invalid_credentials" }, 401);
      throw error;
    }
    if (!data.session) return json({ error: "no_session" }, 500);

    return json({
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      },
    });
  } catch (error) {
    console.error("sign-in failed", error);
    return json({ error: "server_error" }, 500);
  }
});
