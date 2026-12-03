import { useMemo, useState } from "react";
import type { Claim, Company, SiteData } from "../types";
import { claimsFor } from "../lib/data";
import { logoUrl } from "../lib/companies";
import { checkableShare, pct, verdict } from "../lib/compare";
import { Legend } from "./Highlight";

const STROKE: Record<string, string> = { concrete: "#6fcf83", vague: "#f2c94c", risk: "#eb9a8f", context: "#ebe7dd" };

function Side({ company, claims }: { company: Company; claims: Claim[] }) {
  const example = claims.find((c) => c.label === "concrete");
  const yoy = company.prev ? company.ai_sentences - company.prev.ai_sentences : null;
  return (
    <div className="side">
      <a className="sheet big" href={`#/c/${company.ticker}`}>
        <div className="who">
          <img src={logoUrl(company.ticker)} alt="" width={22} height={22} />
          {company.name}
        </div>
        <div className="form">10-K · fiscal {company.fiscal_year}</div>
        <div className="strokes">
          {claims.slice(0, 130).map((c, i) => (
            <i key={i} className={c.label} style={{ width: `${35 + ((c.sentence.length * 7) % 65)}%` }} />
          ))}
        </div>
      </a>
      <dl className="nums">
        <div><dt>AI sentences</dt><dd>{company.ai_sentences}{yoy !== null && yoy !== 0 && <small> ({yoy > 0 ? "+" : ""}{yoy} vs last year)</small>}</dd></div>
        <div><dt><mark className="concrete">checkable</mark></dt><dd>{company.concrete} <small>({pct(checkableShare(company))} of AI sentences)</small></dd></div>
        <div><dt><mark className="vague">vague claims</mark></dt><dd>{company.vague}</dd></div>
        <div><dt><mark className="risk">risk warnings</mark></dt><dd>{company.risk}</dd></div>
      </dl>
      <p className="example">
        {example ? (
          <>
            <span className="label">A checkable claim:</span> <mark className="concrete">{example.sentence}</mark>{" "}
            <a href={example.url} target="_blank" rel="noopener">p. {example.page} &rarr;</a>
          </>
        ) : (
          <span className="label">No checkable claims about its own AI in this filing.</span>
        )}
      </p>
    </div>
  );
}

/** Draw a 1200x630 share card (the size LinkedIn and X use for link previews) and download it. */
function downloadCard(a: Company, b: Company, ca: Claim[], cb: Claim[], line: string) {
  const W = 1200, H = 630, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#efede6"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#222"; g.font = "bold 30px Georgia, serif"; g.fillText("AI Hype Checker", 60, 70);
  g.fillStyle = "#666"; g.font = "22px Georgia, serif"; g.fillText("What big companies told the SEC about AI, sentence by sentence", 60, 106);
  const panel = (c: Company, claims: Claim[], x: number) => {
    g.fillStyle = "#fffdf8"; g.fillRect(x, 140, 500, 340); g.strokeStyle = "#dedad0"; g.strokeRect(x, 140, 500, 340);
    g.fillStyle = "#222"; g.font = "bold 28px Georgia, serif"; g.fillText(c.name, x + 24, 184);
    g.fillStyle = "#666"; g.font = "18px Helvetica, Arial, sans-serif";
    g.fillText(`${c.ai_sentences} AI sentences · ${c.concrete} checkable (${pct(checkableShare(c))})`, x + 24, 214);
    claims.slice(0, 40).forEach((cl, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      g.fillStyle = STROKE[cl.label] ?? "#ebe7dd";
      g.fillRect(x + 24 + col * 232, 236 + row * 11, 60 + ((cl.sentence.length * 7) % 150), 6);
    });
  };
  panel(a, ca, 60); panel(b, cb, 640);
  g.fillStyle = "#222"; g.font = "24px Georgia, serif";
  const words = line.split(" "); let cur = "", y = 532;
  for (const w of words) {
    if (g.measureText(cur + w).width > 1080) { g.fillText(cur.trim(), 60, y); cur = ""; y += 32; }
    cur += w + " ";
  }
  g.fillText(cur.trim(), 60, y);
  g.fillStyle = "#999"; g.font = "18px Helvetica, Arial, sans-serif"; g.fillText("tejesh18.github.io/ai-hype-checker", 60, 606);
  cv.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `ai-hype-${a.ticker}-vs-${b.ticker}.png`;
    link.click();
    URL.revokeObjectURL(link.href);
  });
}

export function Compare({ data, left, right }: { data: SiteData; left?: string; right?: string }) {
  const list = useMemo(() => [...data.companies].sort((x, y) => x.name.localeCompare(y.name)), [data]);
  const find = (t?: string) => data.companies.find((c) => c.ticker === t);
  const a = find(left) ?? find("AAPL") ?? list[0];
  const b = find(right) ?? find("NVDA") ?? list[1];
  const ca = useMemo(() => claimsFor(data, a), [data, a]);
  const cb = useMemo(() => claimsFor(data, b), [data, b]);
  const [copied, setCopied] = useState(false);
  const line = verdict(a, b);

  const go = (l: string, r: string) => { window.location.hash = `#/compare/${l}/${r}`; };
  const picker = (value: string, onChange: (t: string) => void, label: string) => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {list.map((c) => <option key={c.ticker} value={c.ticker}>{c.name}</option>)}
    </select>
  );

  return (
    <>
      <div className="intro">
        <p>Pick two companies and see how much of their AI talk you could actually check.</p>
      </div>
      <div className="vs">
        {picker(a.ticker, (t) => go(t, b.ticker), "First company")}
        <span>vs</span>
        {picker(b.ticker, (t) => go(a.ticker, t), "Second company")}
      </div>
      <p className="verdict">{line}</p>
      <Legend />
      <div className="pair">
        <Side company={a} claims={ca} />
        <Side company={b} claims={cb} />
      </div>
      <div className="share">
        <button type="button" onClick={() => downloadCard(a, b, ca, cb, line)}>Download share card</button>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true), () => setCopied(false))}
        >
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
    </>
  );
}
