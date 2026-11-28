import { NextResponse } from "next/server";
import { searchSymbols } from "@/lib/opensymbols";
import { resolveFamilyContext } from "@/lib/familyContext";
import { cleanSymbolName } from "@/lib/formatSymbolName";
import { filterChildSafeSymbols } from "@/lib/contentFilter";
import { filterRelevantSymbols } from "@/lib/searchRelevance";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query || query.trim().length === 0) {
    return NextResponse.json({ error: "Missing search query" }, { status: 400 });
  }

  // Safe search is controlled entirely server-side based on session/device
  // state — the client never sends a "safe" flag, so there's nothing for a
  // child (or a bug) to flip. `alwaysSafeSearch` lets a family (e.g. a
  // school) force filtering for EVERY user, including parent-role
  // accounts — used independently of isParent, which still gates all
  // other admin capabilities normally.
  const { isParent, alwaysSafeSearch } = await resolveFamilyContext();
  const useSafeSearch = !isParent || alwaysSafeSearch;

  try {
    const results = await searchSymbols(query.trim(), { safe: useSafeSearch });
    let simplified = results.map((r) => ({
      id: r.id,
      name: cleanSymbolName(r.name),
      imageUrl: r.image_url,
      license: r.license,
    }));

    // Drop results that don't relate to what was typed (OpenSymbols'
    // fuzzy matching returns things like "handcuffs" for "happy"), and
    // put the closest matches first. Applies in every mode.
    simplified = filterRelevantSymbols(simplified, query.trim());

    // Second, independent layer of content filtering, on top of
    // OpenSymbols' own `safe` parameter — not a replacement for it.
    if (useSafeSearch) {
      simplified = filterChildSafeSymbols(simplified);
    }

    return NextResponse.json(simplified);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Symbol search unavailable" }, { status: 502 });
  }
}
