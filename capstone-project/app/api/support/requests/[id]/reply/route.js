import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { resolveAdmin } from "@/lib/adminAuth";
import { sendEmail } from "@/lib/email";
import { SUPPORT_TEAM_EMAIL, TEAM_MEMBERS, canAdminSeeRequest } from "@/lib/teamMembers";

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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
  const { message } = await request.json();

  const trimmed = message?.trim();
  if (!trimmed) {
    return NextResponse.json({ error: "Reply message cannot be empty" }, { status: 400 });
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
  // A request sent to a specific team member can only be answered by them.
  if (!original || !canAdminSeeRequest(memberKey, original.sent_to)) {
    return NextResponse.json({ error: "Support request not found" }, { status: 404 });
  }

  // Reply from the signed-in admin's own team address (e.g.
  // elizabeth@mywordsmatter.app), so the customer's answer comes back to
  // them. Admins not linked to a team member reply from support@.
  const member = memberKey ? TEAM_MEMBERS[memberKey] : null;
  const fromAddress = member
    ? `${member.label} at My Words Matter <${member.email}>`
    : `My Words Matter Support <${SUPPORT_TEAM_EMAIL}>`;

  try {
    await sendEmail({
      to: original.email,
      from: fromAddress,
      replyTo: member ? member.email : SUPPORT_TEAM_EMAIL,
      subject: `Re: Your message to My Words Matter Support`,
      html: `
        <p>Hi ${escapeHtml(original.name)},</p>
        <p>${escapeHtml(trimmed).replace(/\n/g, "<br>")}</p>
        ${member ? `<p>${escapeHtml(member.label)}<br>My Words Matter</p>` : ""}
        <hr>
        <p style="color:#666;font-size:0.9em;">Your original message: "${escapeHtml(original.message)}"</p>
      `,
    });
  } catch (sendError) {
    return NextResponse.json(
      { error: `The reply couldn't be sent: ${sendError.message}` },
      { status: 502 }
    );
  }

  const update = {
    status: "resolved",
    replied_at: new Date().toISOString(),
    reply_message: trimmed,
    replied_by: member ? member.label : adminEmail,
  };
  let { error: updateError } = await svc.from("support_requests").update(update).eq("id", id);

  // If the replied_by column hasn't been added in Supabase yet, save the rest.
  if (updateError && /replied_by/.test(updateError.message || "")) {
    delete update.replied_by;
    ({ error: updateError } = await svc.from("support_requests").update(update).eq("id", id));
  }

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ sent: true });
}
