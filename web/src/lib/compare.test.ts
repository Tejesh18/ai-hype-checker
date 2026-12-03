import { describe, expect, it } from "vitest";
import type { Company } from "../types";
import { checkableShare, pct, verdict } from "./compare";

const co = (name: string, over: Partial<Company> = {}): Company => ({
  ticker: name.toUpperCase(),
  name,
  fiscal_year: 2026,
  ai_sentences: 20,
  concrete: 5,
  vague: 5,
  risk: 8,
  context: 2,
  substance: 0.5,
  prev: null,
  delta: null,
  ...over,
});

describe("verdict", () => {
  it("names the company with more checkable claims", () => {
    expect(verdict(co("Apple", { substance: 0.1 }), co("NVIDIA", { substance: 0.8 }))).toBe(
      "NVIDIA backs up its AI talk more: 80% of its claims are checkable, vs 10% for Apple.",
    );
  });

  it("calls a near-tie even", () => {
    expect(verdict(co("A", { substance: 0.5 }), co("B", { substance: 0.52 }))).toMatch(/^About even/);
  });

  it("handles a company that doesn't mention AI", () => {
    expect(verdict(co("Coke", { ai_sentences: 0, substance: null }), co("Meta"))).toBe(
      "Coke doesn't mention AI; Meta has 20 AI sentences.",
    );
  });

  it("contrasts a company with too few claims to score against one that scores", () => {
    expect(verdict(co("Apple", { ai_sentences: 47, concrete: 0, substance: null }), co("NVIDIA", { concrete: 33 }))).toBe(
      "NVIDIA backs up its AI talk with 33 checkable claims. Apple has 47 AI sentences and 0 checkable: mostly risk warnings and background.",
    );
  });

  it("handles neither company scoring", () => {
    expect(verdict(co("A", { substance: null }), co("B", { substance: null }))).toMatch(/^Neither makes enough claims/);
  });
});

describe("checkableShare", () => {
  it("is concrete over all AI sentences", () => {
    expect(pct(checkableShare(co("X", { ai_sentences: 47, concrete: 0 })))).toBe("0%");
    expect(checkableShare(co("Y", { ai_sentences: 0 }))).toBeNull();
  });
});
