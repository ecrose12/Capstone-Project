// app/api/account/delete/route.js
// Permanently deletes the signed-in person's account (website or phone app).
// App Store rule 5.1.1(v) requires this, and Google Play asks for it too.
//
// What gets deleted:
//   - This person's login and their membership in their family/school account.
//   - If nobody else (no other parent, caregiver or teacher) is left in that
//     family/school account, everything saved for it too: schedules,
//     emergency info, paired devices, pairing codes, invites and settings.
//     If someone else is still in it, the shared data stays for them.
// The request must include { "confirm": "DELETE" }, so it can't happen by accident.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function serviceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

// Runs one delete and throws if it fails, so we stop before removing the login.
async function remove(query, what) {
  const { error } = await query;
  if (error) throw new Error(`Couldn't delete ${what}: ${error.message}`);
}

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    // handled below
  }
  if (body?.confirm !== "DELETE") {
    return NextResponse.json({ error: "Please confirm that you want to delete your account." }, { status: 400 });
  }

  const svc = serviceClient();

  try {
    // Every family/school account this person belongs to.
    const [{ data: memberRows, error: memberError }, { data: parentRows, error: parentError }] =
      await Promise.all([
        svc.from("family_members").select("family_id").eq("user_id", user.id),
        svc.from("family_parents").select("family_id").eq("parent_id", user.id),
      ]);
    if (memberError) throw new Error(memberError.message);
    if (parentError) throw new Error(parentError.message);

    const familyIds = [
      ...new Set([...(memberRows || []), ...(parentRows || [])].map((r) => r.family_id).filter(Boolean)),
    ];

    for (const familyId of familyIds) {
      const [{ count: otherMembers, error: e1 }, { count: otherParents, error: e2 }] = await Promise.all([
        svc
          .from("family_members")
          .select("user_id", { count: "exact", head: true })
          .eq("family_id", familyId)
          .neq("user_id", user.id),
        svc
          .from("family_parents")
          .select("parent_id", { count: "exact", head: true })
          .eq("family_id", familyId)
          .neq("parent_id", user.id),
      ]);
      if (e1) throw new Error(e1.message);
      if (e2) throw new Error(e2.message);

      if ((otherMembers || 0) + (otherParents || 0) > 0) {
        // Someone else still uses this account: only remove this person.
        await remove(
          svc.from("family_members").delete().eq("family_id", familyId).eq("user_id", user.id),
          "family membership"
        );
        await remove(
          svc.from("family_parents").delete().eq("family_id", familyId).eq("parent_id", user.id),
          "family membership"
        );
        continue;
      }

      // This person was the only grown-up: delete everything saved for it.
      // Order matters: things that point at devices/families go first.
      await remove(svc.from("schedules").delete().eq("family_id", familyId), "schedules");
      await remove(svc.from("emergency_info").delete().eq("family_id", familyId), "emergency information");
      await remove(svc.from("pairing_codes").delete().eq("family_id", familyId), "pairing codes");
      await remove(svc.from("account_invites").delete().eq("family_id", familyId), "invites");
      await remove(svc.from("family_settings").delete().eq("family_id", familyId), "settings");
      await remove(svc.from("devices").delete().eq("family_id", familyId), "paired devices");
      await remove(svc.from("family_members").delete().eq("family_id", familyId), "family membership");
      await remove(svc.from("family_parents").delete().eq("family_id", familyId), "family membership");
      await remove(svc.from("families").delete().eq("id", familyId), "the family account");
    }

    // Anything else tied to this person.
    await remove(svc.from("account_invites").delete().eq("created_by", user.id), "invites");
    await remove(svc.from("child_access_requests").delete().eq("child_user_id", user.id), "access requests");

    // Finally, the login itself.
    const { error: deleteUserError } = await svc.auth.admin.deleteUser(user.id);
    if (deleteUserError) throw new Error(`Couldn't delete the login: ${deleteUserError.message}`);
  } catch (err) {
    console.error("Account deletion failed:", err);
    return NextResponse.json(
      { error: "Something went wrong deleting your account. Please try again, or contact support." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
