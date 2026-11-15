import { GLOSSARY } from "./glossary";

export type GlossaryHit = { id: string; term: string; meaning: string };

/**
 * Read-only lookup of the plain-language glossary. Term matches rank before meaning-only
 * matches. Explanations only: the backend defines what each word actually does.
 */
export function searchGlossary(query: string, limit = 4): GlossaryHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const entries: GlossaryHit[] = Object.entries(GLOSSARY).map(([id, entry]) => ({
    id,
    term: entry.term,
    meaning: entry.meaning,
  }));
  const byTerm = entries.filter((e) => e.term.toLowerCase().includes(q));
  const byMeaning = entries.filter((e) => !byTerm.includes(e) && e.meaning.toLowerCase().includes(q));
  return [...byTerm, ...byMeaning].slice(0, limit);
}
