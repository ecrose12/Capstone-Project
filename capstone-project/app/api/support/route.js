import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { SUPPORT_TEAM_EMAIL, SUPPORT_TEAM_KEY, TEAM_MEMBERS, isTeamMemberKey } from "@/lib/teamMembers";

// The form only sends a choice ("team" / "elizabeth" / "laura"); the email
// address is looked up here on the server, so nobody can make the form send
// mail to some other address. The list lives in lib/teamMembers.js.
const DEFAULT_SUPPORT_EMAIL = SUPPORT_TEAM_EMAIL;

function escapeHtml(text) {
  return String(text)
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

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const name = body?.name?.trim();
  const email = body?.email?.trim();
  const message = body?.message?.trim();

  if (!name || !email || !email.includes("@") || !message) {
    return NextResponse.json({ error: "Please fill in all fields with a valid email" }, { status: 400 });
  }

  // "team" (or nothing, for older app versions) goes to the Support Team.
  // "member" must come with a teamMember key that's in TEAM_MEMBERS.
  const sendTo = body?.sendTo || "team";
  let member = null;
  if (sendTo === "member") {
    const key = body?.teamMember;
    member = isTeamMemberKey(key) ? TEAM_MEMBERS[key] : null;
    if (!member) {
      return NextResponse.json({ error: "Please choose which team member to send this to" }, { status: 400 });
    }
  } else if (sendTo !== "team") {
    return NextResponse.json({ error: "Please choose who to send this to" }, { status: 400 });
  }

  const svc = serviceClient();
  const sentToKey = member ? body.teamMember : SUPPORT_TEAM_KEY;
  let { error } = await svc
    .from("support_requests")
    .insert({ name, email, message, sent_to: sentToKey });

  // If the sent_to column hasn't been added in Supabase yet, still save the
  // request (without it) rather than losing the message.
  if (error && /sent_to/.test(error.message || "")) {
    console.error("support_requests.sent_to column is missing — run the SQL in SUPPORT-INBOX-CHANGES.md");
    ({ error } = await svc.from("support_requests").insert({ name, email, message }));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  try {
    let teamEmails;
    if (member) {
      teamEmails = [member.email];
    } else {
      // support@mywordsmatter.app always receives Support Team requests,
      // regardless of environment configuration. SUPPORT_TEAM_EMAILS can add
      // *additional* recipients but can't accidentally remove this one.
      const extraEmails = (process.env.SUPPORT_TEAM_EMAILS || "")
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean)
        .filter((e) => e.toLowerCase() !== DEFAULT_SUPPORT_EMAIL.toLowerCase());
      teamEmails = [DEFAULT_SUPPORT_EMAIL, ...extraEmails];
    }

    const sentToLabel = member ? member.label : "Support Team";

    await sendEmail({
      to: teamEmails,
      subject: `New Support Request from ${name}${member ? ` (for ${member.label})` : ""}`,
      replyTo: email,
      html: `
        <p><strong>Sent to:</strong> ${escapeHtml(sentToLabel)}</p>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
      `,
    });
  } catch (emailError) {
    console.error("Failed to send support notification email:", emailError);
  }

  return NextResponse.json({ sent: true });
}
