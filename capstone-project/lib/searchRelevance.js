// Keeps picture-search results that actually relate to what was typed.
//
// OpenSymbols does "fuzzy" matching and also matches hidden tags, so a
// search for "happy" can come back with "handcuffs", "hanging platform",
// "pumpkin", "bingo" and so on. This keeps a result only when its NAME
// contains every main word you typed, or a form of that word:
//   happy  -> "happy", "happy birthday", "happiness", "unhappy"
//   eat    -> "eat", "eating", "eats", "eat lunch"
//   thank you -> "thank you", "thanks", "thankful"
// Small helper words ("to", "the", "you", "please"...) are optional when
// the search also has a main word, so "thank you" still finds "thanks".

// Never required when the search has at least one other word.
const OPTIONAL_WORDS = new Set([
  "a", "an", "the", "to", "of", "for", "and", "or", "in", "on", "at", "is",
  "are", "be", "it", "its", "i", "me", "my", "you", "your", "we", "us",
  "our", "they", "them", "he", "she", "him", "her", "please", "with",
]);

// Endings that turn a word into another form of the same word.
const SUFFIXES = [
  "s", "es", "ed", "d", "ing", "er", "ers", "est", "ly", "ful", "fully",
  "ness", "y", "ies", "ied", "ier", "iest", "iness", "ily", "ment", "able",
];

function words(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/[\s-]+/)
    .map((w) => w.replace(/'/g, ""))
    .filter(Boolean);
}

// Rough "root" of a word: happy/happiness/happier -> "happ",
// running/runs -> "run", making -> "mak".
function root(word) {
  let w = word;
  for (const end of ["iness", "fully", "ness", "ment", "ful", "able", "ing", "ies", "ied", "ier", "iest", "ily", "est", "ers", "er", "ed", "es", "ly", "s", "y", "e", "i"]) {
    if (w.length - end.length >= 3 && w.endsWith(end)) {
      w = w.slice(0, -end.length);
      break;
    }
  }
  // "running" -> "runn" -> "run"
  if (w.length >= 4 && w[w.length - 1] === w[w.length - 2]) w = w.slice(0, -1);
  return w;
}

// Does one word in a result name match one typed word?
function wordMatches(nameWord, typed) {
  if (nameWord === typed) return true;
  if (typed.length < 2) return false;

  // "unhappy" -> "happy"
  const bare = nameWord.startsWith("un") && nameWord.length > 4 ? nameWord.slice(2) : nameWord;

  for (const w of bare === nameWord ? [nameWord] : [nameWord, bare]) {
    if (w === typed) return true;
    // typed word + a normal ending ("eat" -> "eating", "thank" -> "thanks")
    if (w.startsWith(typed)) {
      const rest = w.slice(typed.length);
      if (SUFFIXES.includes(rest)) return true;
      // doubled letter: "run" -> "running", "stop" -> "stopped"
      if (rest[0] === typed[typed.length - 1] && SUFFIXES.includes(rest.slice(1))) return true;
      // longer compound word: "sun" -> "sunflower", "foot" -> "football"
      if (typed.length >= 3 && rest.length >= 4) return true;
    }
    // same root: "happy" <-> "happiness", "make" <-> "making"
    if (typed.length >= 3) {
      const a = root(w);
      const b = root(typed);
      if (a.length >= 3 && a === b) return true;
    }
    // the typed word is a longer form of the name: "eating" -> "eat"
    if (w.length >= 3 && typed.startsWith(w) && SUFFIXES.includes(typed.slice(w.length))) return true;
  }
  return false;
}

function requiredWords(query) {
  const typed = words(query);
  const main = typed.filter((w) => !OPTIONAL_WORDS.has(w));
  return main.length > 0 ? main : typed;
}

// 0 = not related, higher = better match.
export function relevanceScore(name, query) {
  const required = requiredWords(query);
  if (required.length === 0) return 1;

  const nameWords = words(name);
  const matched = required.filter((t) => nameWords.some((nw) => wordMatches(nw, t))).length;
  if (matched === 0) return 0;

  const cleanName = nameWords.join(" ");
  const cleanQuery = words(query).join(" ");
  if (cleanName === cleanQuery) return 100; // exact: "happy" for "happy"
  if (matched === required.length) {
    // all words matched; shorter names first ("happy" before
    // "happy birthday to you")
    return 50 - Math.min(nameWords.length, 40);
  }
  return matched / required.length; // partial (only used as a fallback)
}

// Filters and sorts results. Results that match every main word are kept.
// If nothing matches every word (e.g. a long phrase), results matching
// at least one main word are shown instead so the list isn't empty.
export function filterRelevantSymbols(symbols, query) {
  const scored = symbols.map((s, i) => ({ s, i, score: relevanceScore(s.name, query) }));

  let kept = scored.filter((x) => x.score >= 1);
  if (kept.length === 0) kept = scored.filter((x) => x.score > 0);

  kept.sort((a, b) => b.score - a.score || a.i - b.i);
  return kept.map((x) => x.s);
}
