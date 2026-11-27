// lib/supabase/server.js — for use in Server Components / Route Handlers
//
// Two ways someone can be logged in:
//   1. Website: the browser sends the login cookie (unchanged from before).
//   2. Phone app: the app sends "Authorization: Bearer <login token>",
//      the standard way phone apps prove who they are.
// Every route that calls createClient() + supabase.auth.getUser() works with
// both, so no route needs its own change.
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";

// Reads the login token the phone app sends, if there is one.
export async function getBearerToken() {
  const headerStore = await headers();
  const value = headerStore.get("authorization") || "";
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function createClient() {
  const token = await getBearerToken();
  if (token) {
    return createAppClient(token);
  }

  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}

// A Supabase client acting as the phone app's logged-in user.
// Database reads and writes go out with the user's token, so the same
// row-level security rules apply as on the website. getUser() checks the
// token with Supabase every time, so a fake or expired token gets no user.
function createAppClient(token) {
  const client = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }
  );
  const getUser = client.auth.getUser.bind(client.auth);
  client.auth.getUser = (jwt) => getUser(jwt ?? token);
  return client;
}
