// Child-safe filter for picture names. Used on top of OpenSymbols' own
// "safe" setting whenever safe search is on (Child Mode, a paired child
// device, or a family with "always safe search").
//
// Three lists:
//   BLOCKED_WORDS   - whole words. Plain endings are also caught
//                     automatically (gun -> guns, smoke -> smoked/smoker).
//   BLOCKED_STEMS   - word beginnings; catches every word starting with
//                     them (tortur -> torture, tortured, torturing).
//   BLOCKED_PHRASES - phrases matched anywhere in the name.
// Words match as whole words, so "ass" does NOT block "class" or "glass",
// "gin" does NOT block "ginger", and "war" does NOT block "warm".
//
// Words a child may need to tell an adult something important (hurt,
// sick, bully, scared, injury) are deliberately NOT blocked.

const BLOCKED_WORDS = [
  // sexual
  "sex", "sexy", "porn", "porno", "nude", "nudity", "naked", "penis", "vagina",
  "breast", "boob", "genital", "orgasm", "erotic", "condom", "lingerie",
  "stripper", "strip club", "prostitute", "hooker", "brothel", "fetish",
  "horny", "seduce", "seductive", "kinky", "viagra",
  // swearing
  "damn", "ass", "asshole", "bastard", "crap", "cock", "dick", "pussy",
  "whore", "slut", "cunt", "piss", "bitch", "hell", "wtf",
  // violence
  "kill", "killer", "murder", "suicide", "rape", "rapist", "molest",
  "assault", "stab", "stabbed", "stabbing", "shoot", "shooting",
  "gunshot", "massacre", "genocide", "corpse", "dead body", "gore", "gory",
  "blood", "bloody", "bleeding", "overdose", "self-harm", "selfharm",
  "violence", "violent", "fight", "fighting", "punch", "slap", "slapping",
  "strangle", "hanged", "noose", "execute", "execution", "electric chair",
  "behead", "war", "warfare", "battle", "riot", "kidnap", "hostage",
  "torture", "abuse", "beat up", "brutal", "gang", "mafia",
  // weapons
  "gun", "handgun", "firearm", "rifle", "shotgun", "pistol", "revolver",
  "machine gun", "ammo", "ammunition", "bullet", "knife", "knives",
  "dagger", "sword", "machete", "weapon", "bomb", "explosive", "grenade",
  "missile", "rocket launcher", "landmine", "terrorist", "terrorism",
  "sniper", "taser", "brass knuckles", "crossbow",
  // drugs, smoking, alcohol
  "drug", "dope", "cocaine", "heroin", "meth", "methamphetamine", "weed",
  "marijuana", "cannabis", "opioid", "opium", "fentanyl", "lsd",
  "ecstasy", "mdma", "stoned", "drug dealer", "syringe",
  "smoke", "smoking", "cigarette", "cigar", "cigarillo", "tobacco",
  "nicotine", "ashtray", "vape", "vaping", "ecig", "e-cigarette",
  "hookah", "bong", "smoking pipe", "tobacco pipe",
  "alcohol", "alcoholic", "beer", "wine", "vodka", "whiskey", "whisky",
  "rum", "gin", "tequila", "champagne", "prosecco", "cocktail", "liquor",
  "booze", "brandy", "lager", "pub", "bartender", "brewery", "drunk",
  "hangover", "intoxicated", "tipsy", "shot glass", "martini",
  "margarita", "wine glass", "beer glass",
  // gambling
  "gamble", "gambling", "casino", "poker", "lottery", "slot machine",
  "betting",
  // hate / extremism
  "nazi", "hitler", "kkk", "swastika", "supremacist", "extremist",
  "racist", "racism", "slur",
  // scary
  "ghost", "zombie", "demon", "devil", "satan", "occult", "horror",
  "haunted", "possessed", "exorcism", "graveyard", "coffin", "vampire",
];

const BLOCKED_STEMS = [
  "fuck", "shit", "masturbat", "pornograph", "sexual", "intoxicat",
  "decapitat", "exorcis", "tortur", "murder", "suicid", "terroris",
  "cigarett", "marijuan", "cocain", "molest", "kidnap", "strangl",
  "slaughter", "mutilat", "dismember", "bloodshed",
];

const BLOCKED_PHRASES = [
  "hit by", "hit with", "hurt by", "hurt with", "hit someone",
  "cruelty", "cruel to",
  "beaten", "beat with", "beat by",
  "kicked by", "kicked with", "punched", "slapped",
  "attacked by", "stabbed by",
  "self harm", "harm to self",
  "sharp object", "in mouth", "pushing eye", "poke eye", "poking eye",
  "eye object", "throwing stick", "throw stick", "stick at animal",
  "swallow", "choking hazard", "middle finger",
];

// Harmless names that would otherwise trip a blocked word. These are
// removed from the name before checking, so "killer whale" is allowed
// but "killer whale with a gun" is still blocked.
const ALLOWED_PHRASES = ["killer whale", "swordfish", "sword fish", "smokey bear", "fire fighter", "firefighter", "pillow fight", "snowball fight", "glue gun"];

const escape = (t) =>
  t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]+");

// whole word, plus plain endings. Words ending in "e" take s/d/r/rs
// (smoke -> smokes, smoked, smoker); others take s/es/ed/er/ers/ing
// (gun -> guns, kill -> killed, killing). Kept this tight on purpose so
// "war" does not block "ward" or "warm".
const E_WORDS = BLOCKED_WORDS.filter((w) => w.endsWith("e"));
const OTHER_WORDS = BLOCKED_WORDS.filter((w) => !w.endsWith("e"));
const BLOCKED_WORDS_PATTERN = new RegExp(
  `\\b(?:(?:${E_WORDS.map(escape).join("|")})(?:s|d|r|rs)?|(?:${OTHER_WORDS.map(escape).join("|")})(?:s|es|ed|er|ers|ing)?)\\b`,
  "i"
);

const BLOCKED_STEMS_PATTERN = new RegExp(`\\b(${BLOCKED_STEMS.map(escape).join("|")})`, "i");

export function isChildSafeText(text) {
  if (!text) return true;
  // Treat "to_smoke" the same as "to smoke"
  let normalized = text.toLowerCase().replace(/_+/g, " ");
  for (const ok of ALLOWED_PHRASES) normalized = normalized.split(ok).join(" ");
  if (BLOCKED_WORDS_PATTERN.test(normalized)) return false;
  if (BLOCKED_STEMS_PATTERN.test(normalized)) return false;
  if (BLOCKED_PHRASES.some((phrase) => normalized.includes(phrase))) return false;
  return true;
}

export function filterChildSafeSymbols(symbols) {
  return symbols.filter((s) => isChildSafeText(s.name));
}
