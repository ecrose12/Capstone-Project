// The privacy policy text. Shown at mywordsmatter.app/privacy and linked from
// the App Store and Google Play listings. DRAFT: please read it carefully and
// update anything that isn't accurate before publishing.

export const LAST_UPDATED = "November 28, 2026, 11:30 AM CST";

// Words in the policy that become links to other pages.
export const PRIVACY_LINKS = { "Contact Support page": "/support" };

export const PRIVACY_SECTIONS = [
  {
    heading: "Who we are",
    paragraphs: [
      "My Words Matter is a free picture communication (AAC) app, available at mywordsmatter.app and as an app for iPhone, iPad and Android. It is made by Elizabeth Crose and Laura Sohl. You can reach us through the Contact Support page.",
    ],
  },
  {
    heading: "The short version",
    paragraphs: [
      "We collect only what the app needs to work. We don't show ads, we don't sell or rent your information, and we don't track you across other apps or websites.",
      "You can use most of My Words Matter without an account. Children and students using a paired device never need an email address or a login.",
    ],
  },
  {
    heading: "What we collect",
    list: [
      "Account information: if you create an account, your email address and password. Your password is stored securely by our login provider, and we can never see it.",
      "What you save: schedules, chore lists, emergency phrases, your Introduce Myself message, and the names you give paired devices.",
      "Emergency information: if a parent or caregiver chooses to fill in Basic Information, Medical ID or Emergency Contact, we store what they type so it can be shown on their family's devices. This can include health information. It is optional, and only the account holder can add or change it.",
      "Device pairing: when a device is paired, we store a random code that links it to the family or school account. We store this code in a scrambled (hashed) form. It isn't an advertising ID and isn't used to track anyone.",
      "Support messages: if you contact support, we receive your name, email address and message.",
      "Picture searches: when you search for a picture card, the words you search for are sent to OpenSymbols.org to find matching pictures. Searches aren't linked to your name or account.",
    ],
  },
  {
    heading: "What we don't collect",
    list: [
      "We don't use advertising, analytics or tracking tools.",
      "We don't collect your location, contacts, photos or microphone recordings.",
      "Text-to-speech runs on your own device. What is spoken isn't sent to us.",
      "Your theme, voice language and search style settings are stored only on your device.",
    ],
  },
  {
    heading: "How we use it",
    paragraphs: [
      "We use this information only to run My Words Matter. That means logging you in, showing your saved schedules and cards on your family's devices, keeping safe search turned on for children and school accounts, and answering support requests. We email you only about your account, such as password resets and invitations, or to reply to you.",
    ],
  },
  {
    heading: "Children",
    paragraphs: [
      "Children and students use My Words Matter through a device paired by a parent, caregiver or teacher. They don't create accounts, and we don't ask them for personal information. Safe search is always on for paired children and for every school account. Parents and caregivers control what is saved for their family, and can ask us to delete it at any time.",
    ],
  },
  {
    heading: "Who helps us run the service",
    paragraphs: [
      "We use a few service providers. They handle information only so that the app can work, and only on our behalf:",
    ],
    list: [
      "Supabase: accounts and the database",
      "Cloudflare: hosting for the website and its server",
      "Resend: sending account and support emails",
      "OpenSymbols.org: the picture symbol library, which receives search words",
    ],
  },
  {
    heading: "Keeping it safe",
    paragraphs: [
      "All information is sent over encrypted connections (HTTPS). On phones, the device pairing code is kept in the phone's secure storage. Each family's information can only be reached by that family's own accounts and paired devices.",
    ],
  },
  {
    heading: "Your choices and deleting your information",
    paragraphs: [
      "You can change or remove saved schedules, cards and emergency information at any time. To delete your account, go to My Account in the app or on mywordsmatter.app and choose Delete My Account. This deletes your login right away. If no other parent, caregiver or teacher shares your account, it also deletes everything saved for it. You can also ask us to delete it through the Contact Support page, using your account's email address, and we will delete it within 30 days.",
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      "If we change this policy, we will update this page and the date below. If the changes are significant, we will tell account holders by email.",
    ],
  },
];
