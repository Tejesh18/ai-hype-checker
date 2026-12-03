import { useMemo, useState } from "react";
import type { SiteData } from "../types";
import { claimsFor } from "../lib/data";
import { notes } from "../lib/notes";
import { FilingSheet } from "./FilingSheet";
import { Legend } from "./Highlight";
import { UnderTheHood } from "./UnderTheHood";

export function FilingWall({ data }: { data: SiteData }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.companies
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().startsWith(q))
      .sort((a, b) => b.ai_sentences - a.ai_sentences);
  }, [data, query]);

  // the headline number comes from the data, not a hard-coded claim
  // both years of filings, the same 1,177 sentences the README reports
  const totals = data.companies.reduce(
    (t, c) => ({ ai: t.ai + c.ai_sentences + (c.prev?.ai_sentences ?? 0), ok: t.ok + c.concrete + (c.prev?.concrete ?? 0) }),
    { ai: 0, ok: 0 },
  );
  const share = totals.ai ? Math.round((100 * totals.ok) / totals.ai) : 0;
  const apple = data.companies.find((c) => c.ticker === "AAPL");
  const nvidia = data.companies.find((c) => c.ticker === "NVDA");

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="kicker">From the last two annual reports of {data.companies.length} big companies, filed with the SEC</p>
          <h1>
            Only {share}% of what they say about AI is something you <mark className="concrete">can actually check</mark>.
          </h1>
          <p className="hero-sub">
            Every big company says it's doing AI now. I read every AI sentence in their 10-K filings and marked each one
            like you would with a highlighter: a claim you could check, a claim you couldn't, a risk warning, or
            background. {totals.ai.toLocaleString()} sentences, {totals.ok.toLocaleString()} checkable.
          </p>
          <div className="cta">
            <a className="btn primary" href="#/compare/AAPL/NVDA">Compare two companies</a>
            <a className="btn" href="#wall">Browse every filing</a>
          </div>
        </div>
        {apple && nvidia && (
          <a className="hero-pair" href="#/compare/AAPL/NVDA" aria-label="Compare Apple and NVIDIA">
            <FilingSheet company={apple} claims={claimsFor(data, apple)} />
            <FilingSheet company={nvidia} claims={claimsFor(data, nvidia)} />
          </a>
        )}
      </section>
      <div id="wall" />
      <Legend />
      <input
        className="find"
        type="search"
        placeholder="Find a company"
        aria-label="Find a company"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="wall">
        {shown.map((c) => (
          <FilingSheet key={c.ticker} company={c} claims={claimsFor(data, c)} />
        ))}
      </div>
      <div className="notes">
        <h3>Things I noticed</h3>
        {notes(data.companies).map((n) => (
          <p key={n.text}>
            {n.text} <a href={`#/c/${n.ticker}`}>See the filing &rarr;</a>
          </p>
        ))}
      </div>
      <UnderTheHood data={data} />
    </>
  );
}
