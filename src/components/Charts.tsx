export function BarChart({
  data,
  height = 160,
  color = "#3563F5"
}: {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label="Graphique">
      {data.map((d, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
          <div
            className="w-full rounded-t-md transition-all"
            style={{ height: `${Math.max((d.value / max) * (height - 28), 2)}px`, background: `linear-gradient(180deg, ${color}, #7657E8)` }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="text-[10px] muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  value,
  max,
  label,
  sublabel,
  size = 132
}: {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  size?: number;
}) {
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  const r = (size - 16) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth="10" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#donut-grad)"
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c * pct} ${c}`}
        />
        <defs>
          <linearGradient id="donut-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3563F5" />
            <stop offset="100%" stopColor="#7657E8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold">{label}</span>
        {sublabel ? <span className="text-[10px] muted">{sublabel}</span> : null}
      </div>
    </div>
  );
}
