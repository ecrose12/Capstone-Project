// The My Words Matter team members a support request can be sent to, and
// which admin sign-in belongs to which team member.
//
// "key" is what the support form sends ("elizabeth" / "laura") and what is
// saved in support_requests.sent_to. Requests for the whole team are saved
// as "team".

export const SUPPORT_TEAM_KEY = "team";
export const SUPPORT_TEAM_EMAIL = "support@mywordsmatter.app";

export const TEAM_MEMBERS = {
  elizabeth: { label: "Elizabeth", email: "elizabeth@mywordsmatter.app" },
  laura: { label: "Laura", email: "laura@mywordsmatter.app" },
};

// Which admin sign-in email belongs to which team member. Signing in with the
// team address itself (e.g. elizabeth@mywordsmatter.app) also works.
// The ADMIN_TEAM_MEMBERS setting can replace this list without a code change:
//   ADMIN_TEAM_MEMBERS="someone@gmail.com:elizabeth,other@gmail.com:laura"
const DEFAULT_ADMIN_TEAM_MEMBERS = {
  "elizabethgcrose@gmail.com": "elizabeth",
  "laura.m.sohl@gmail.com": "laura",
};

export function isTeamMemberKey(key) {
  return typeof key === "string" && Object.hasOwn(TEAM_MEMBERS, key);
}

function adminTeamMemberMap() {
  const setting = (process.env.ADMIN_TEAM_MEMBERS || "").trim();
  if (!setting) return DEFAULT_ADMIN_TEAM_MEMBERS;
  const map = {};
  for (const pair of setting.split(",")) {
    const [email, key] = pair.split(":").map((s) => s?.trim());
    if (email && isTeamMemberKey(key?.toLowerCase())) {
      map[email.toLowerCase()] = key.toLowerCase();
    }
  }
  return map;
}

// Returns the team member key ("elizabeth" / "laura") for an admin's sign-in
// email, or null if that admin isn't linked to a team member.
export function teamMemberKeyForEmail(email) {
  if (!email) return null;
  const lower = email.toLowerCase();
  for (const [key, member] of Object.entries(TEAM_MEMBERS)) {
    if (member.email.toLowerCase() === lower) return key;
  }
  const map = adminTeamMemberMap();
  return Object.hasOwn(map, lower) ? map[lower] : null;
}

// Can this admin see / reply to a request with this sent_to value?
// Support Team requests (and older requests saved before sent_to existed)
// are visible to every admin. Team member requests are only visible to
// that team member.
export function canAdminSeeRequest(adminMemberKey, sentTo) {
  if (!sentTo || sentTo === SUPPORT_TEAM_KEY) return true;
  return adminMemberKey === sentTo;
}
