import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { resolveAdmin } from "@/lib/adminAuth";
import { TEAM_MEMBERS, canAdminSeeRequest } from "@/lib/teamMembers";

function serviceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function GET() {
  const { isAdmin, memberKey } = await resolveAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const svc = serviceClient();
  const { data, error } = await svc
    .from("support_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Support Team requests are shown to every admin. Requests sent to a
  // specific team member are only shown to that team member.
  const visible = (data || []).filter((r) => canAdminSeeRequest(memberKey, r.sent_to));

  return NextResponse.json({
    requests: visible,
    me: memberKey ? { key: memberKey, ...TEAM_MEMBERS[memberKey] } : null,
  });
}
