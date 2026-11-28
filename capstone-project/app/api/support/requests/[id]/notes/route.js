import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { resolveAdmin } from "@/lib/adminAuth";
import { TEAM_MEMBERS, canAdminSeeRequest } from "@/lib/teamMembers";

// Saves the private "Notes:" for one support request. Notes are only for the
// team: they are never emailed to the customer. The same people who can see a
// request can read and edit its notes (Support Team requests: every admin;
// team member requests: only that team member).

const MAX_NOTES_LENGTH = 10000;

function serviceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function POST(request, { params }) {
  const { isAdmin, email: adminEmail, memberKey } = await resolveAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const notes = typeof body?.notes === "string" ? body.notes : "";
  if (notes.length > MAX_NOTES_LENGTH) {
    return NextResponse.json(
      { error: `Notes can be at most ${MAX_NOTES_LENGTH.toLocaleString()} characters` },
      { status: 400 }
    );
  }

  const svc = serviceClient();
  const { data: original, error: fetchError } = await svc
    .from("support_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!original || !canAdminSeeRequest(memberKey, original.sent_to)) {
    return NextResponse.json({ error: "Support request not found" }, { status: 404 });
  }

  const update = {
    admin_notes: notes.trim() ? notes : null,
    notes_updated_at: new Date().toISOString(),
    notes_updated_by: memberKey ? TEAM_MEMBERS[memberKey].label : adminEmail,
  };

  const { error: updateError } = await svc.from("support_requests").update(update).eq("id", id);
  if (updateError) {
    const missingColumn = /admin_notes|notes_updated/.test(updateError.message || "");
    return NextResponse.json(
      {
        error: missingColumn
          ? "Notes aren't set up yet. Run the Notes SQL from SUPPORT-NOTES-CHANGES.md in Supabase."
          : updateError.message,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ saved: true, ...update });
}
