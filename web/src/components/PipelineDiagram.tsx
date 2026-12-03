/** The pipeline drawn as boxes: what runs on AWS every hour to keep this site current. */
export function PipelineDiagram() {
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
