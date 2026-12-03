import type { SiteData } from "../types";

const METHODS: Record<string, string> = {
  rules: "Keyword rules",
  tfidf: "TF-IDF + logistic regression",
  embed: "Embeddings + logistic regression",
  finetune: "Fine-tuned bge-small (PyTorch)",
};

function ago(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 48 ? `${hrs} h ago` : new Date(t).toLocaleDateString();
}

/** The pipeline drawn as boxes: what runs on AWS every hour to keep this site current. */
function Diagram() {
  const box = (x: number, y: number, w: number, title: string, sub: string, tone = "#fffdf8") => (
    <g>
      <rect x={x} y={y} width={w} height={54} rx={6} fill={tone} stroke="#222" strokeWidth={1.2} />
      <text x={x + w / 2} y={y + 23} textAnchor="middle" fontSize={14} fontWeight={700} fill="#222">{title}</text>
      <text x={x + w / 2} y={y + 41} textAnchor="middle" fontSize={11.5} fill="#666">{sub}</text>
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number, dashed = false) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#222" strokeWidth={1.3} markerEnd="url(#ah)" strokeDasharray={dashed ? "4 4" : undefined} />
  );
  return (
    <svg viewBox="0 0 980 250" role="img" aria-label="Pipeline: EventBridge triggers a Lambda that pulls new 10-Ks from SEC EDGAR into S3; a container Lambda scores every AI sentence and publishes JSON through CloudFront to this site; failures go to a dead-letter queue with alarms and a daily replay." style={{ width: "100%", height: "auto", fontFamily: "-apple-system, Segoe UI, Roboto, Arial, sans-serif" }}>
      <defs>
        <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#222" />
        </marker>
      </defs>
      {box(10, 20, 140, "SEC EDGAR", "new 10-K filings", "#f3f1ea")}
      {box(190, 20, 150, "EventBridge", "every hour")}
      {box(380, 20, 150, "Lambda poller", "finds new filings")}
      {box(570, 20, 130, "S3 raw/", "private bucket")}
      {box(740, 20, 230, "Lambda scorer (container)", "bge-small + classifier", "#e9f9ec")}
      {arrow(150, 47, 188, 47)}
      {arrow(340, 47, 378, 47)}
      {arrow(530, 47, 568, 47)}
      {arrow(700, 47, 738, 47)}
      {box(740, 120, 230, "S3 public/data.json", "conditional writes, no lost updates")}
      {box(480, 120, 200, "CloudFront", "only public/ is readable")}
      {box(230, 120, 190, "This site", "React, GitHub Pages", "#e9f9ec")}
      {arrow(855, 74, 855, 118)}
      {arrow(740, 147, 682, 147)}
      {arrow(480, 147, 422, 147)}
      {box(740, 192, 230, "SQS dead-letter queue", "after 3 failed tries", "#fde8e5")}
      {box(480, 192, 200, "CloudWatch alarm", "email + daily replay", "#fde8e5")}
      {arrow(740, 219, 682, 219, true)}
      <text x={10} y={150} fontSize={12} fill="#666">All of it defined</text>
      <text x={10} y={166} fontSize={12} fill="#666">in Terraform.</text>
    </svg>
  );
}

export function UnderTheHood({ data }: { data: SiteData }) {
  const m = data.metrics;
  const when = ago(data.updated);
  const sentences = data.companies.reduce((n, c) => n + c.ai_sentences + (c.prev?.ai_sentences ?? 0), 0);
  return (
    <section className="hood" id="hood">
      <h2>Under the hood</h2>
      <div className="stats">
        <div><b>{sentences.toLocaleString()}</b><span>AI sentences classified</span></div>
        <div><b>{m.n}</b><span>sentences hand-labeled for training and testing</span></div>
        <div><b>{Object.keys(m.results).length}</b><span>approaches compared, {m.folds}-fold cross-validation</span></div>
        <div>
          <b className={data.live ? "live" : ""}>{data.live ? "Live" : "Snapshot"}</b>
          <span>{data.live ? `pipeline runs hourly${when ? `, last update ${when}` : ""}` : "showing the saved copy"}</span>
        </div>
      </div>
      <div className="diagram"><Diagram /></div>
      <h3>Which model labels the sentences</h3>
      <table>
        <thead>
          <tr><th>Approach</th><th className="n">Macro F1</th><th className="n">Checkable</th><th className="n">Vague</th></tr>
        </thead>
        <tbody>
          {Object.entries(m.results).map(([k, r]) => (
            <tr key={k} className={k === "embed" ? "best" : ""}>
              <td>{METHODS[k] ?? k}{k === "embed" ? " · used in production" : ""}</td>
              <td className="n">{r.macro_f1.toFixed(2)}</td>
              <td className="n">{r.per_class_f1.concrete.toFixed(2)}</td>
              <td className="n">{r.per_class_f1.vague.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sub">
        Fine-tuning lost: with about 200 training sentences per fold it overfit. The embeddings model ties TF-IDF overall
        and is clearly better on the checkable class, which is the one that matters here.{" "}
        <a href="https://github.com/Tejesh18/ai-hype-checker">Code, labels and design notes &rarr;</a>
      </p>
    </section>
  );
}
