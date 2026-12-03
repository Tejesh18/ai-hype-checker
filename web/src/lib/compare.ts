import type { Company } from "../types";

/** Share of a company's AI sentences that are checkable claims (0..1), or null with no AI sentences. */
export const checkableShare = (c: Company): number | null => (c.ai_sentences ? c.concrete / c.ai_sentences : null);

export const pct = (x: number | null): string => (x === null ? "n/a" : `${Math.round(x * 100)}%`);

/**
 * One plain sentence comparing two filings. Uses "substance" (concrete / (concrete + vague)),
 * the same measure as the rankings, so risk warnings don't count against careful companies.
 */
export function verdict(a: Company, b: Company): string {
  if (a.ai_sentences === 0 && b.ai_sentences === 0) return `Neither ${a.name} nor ${b.name} mentions AI.`;
  if (a.ai_sentences === 0) return `${a.name} doesn't mention AI; ${b.name} has ${b.ai_sentences} AI sentences.`;
  if (b.ai_sentences === 0) return `${b.name} doesn't mention AI; ${a.name} has ${a.ai_sentences} AI sentences.`;
  if (a.substance === null && b.substance === null) {
    return `Neither makes enough claims about its own AI to score; most of their AI talk is risk warnings or background.`;
  }
  if (a.substance === null || b.substance === null) {
    const [few, other] = a.substance === null ? [a, b] : [b, a];
    return `${other.name} backs up its AI talk with ${other.concrete} checkable claims. ${few.name} has ${few.ai_sentences} AI sentences and ${few.concrete} checkable: mostly risk warnings and background.`;
  }
  if (Math.abs(a.substance - b.substance) < 0.03) {
    return `About even: ${pct(a.substance)} of ${a.name}'s AI claims are checkable, ${pct(b.substance)} of ${b.name}'s.`;
  }
  const [hi, lo] = a.substance > b.substance ? [a, b] : [b, a];
  return `${hi.name} backs up its AI talk more: ${pct(hi.substance)} of its claims are checkable, vs ${pct(lo.substance)} for ${lo.name}.`;
}
