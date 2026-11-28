import { createClient } from "@/lib/supabase/server";
import { teamMemberKeyForEmail } from "@/lib/teamMembers";

// Checks the current signed-in user's email against ADMIN_EMAILS.
// Returns { isAdmin, email, memberKey }. memberKey is "elizabeth" / "laura"
// (see lib/teamMembers.js) or null.
// — used to gate the support inbox and reply routes.
export async function resolveAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { isAdmin: false, email: null, memberKey: null };
  }

  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin = adminEmails.includes(user.email.toLowerCase());
  return {
    isAdmin,
    email: user.email,
    memberKey: isAdmin ? teamMemberKeyForEmail(user.email) : null,
  };
}
