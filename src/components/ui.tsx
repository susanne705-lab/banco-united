import type { ReactNode } from "react";
import { tr, type Dictionary } from "@/lib/i18n";

const TONES: Record<string, string> = {
  neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  blue: "bg-electric-50 text-electric-700 dark:bg-electric/20 dark:text-electric-100",
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200"
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  DRAFT: "neutral",
  SUBMITTED: "blue",
  UNDER_REVIEW: "blue",
  DOCUMENTS_REQUESTED: "amber",
  APPROVED: "green",
  REJECTED: "red",
  PENDING_SIGNATURE: "amber",
  READY_FOR_DISBURSEMENT: "violet",
  DISBURSED: "green",
  IN_REPAYMENT: "blue",
  OVERDUE: "red",
  REPAID: "green",
  PENDING: "amber",
  PROCESSING: "blue",
  SUCCEEDED: "green",
  FAILED: "red",
  CANCELLED: "neutral",
  VERIFICATION: "amber",
  AUTHORIZED: "violet",
  REQUESTED: "blue",
  ACTIVE: "green",
  BLOCKED: "red",
  PENDING_VERIFICATION: "amber",
  VERIFIED: "green",
  DISABLED: "neutral",
  IN_REVIEW: "blue",
  CHANGES_REQUIRED: "amber",
  VALIDATED: "green",
  SENT: "blue",
  ARCHIVED: "neutral",
  OPEN: "blue",
  CLOSED: "neutral",
  IN_PROGRESS: "blue",
  WAITING_CUSTOMER: "amber",
  PAID: "green",
  ISSUED: "blue",
  REFUNDED: "violet",
  DUE: "amber",
  WAIVED: "neutral",
  SUSPENDED: "red",
  COMPLETED: "green",
  NEW: "blue"
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`badge ${TONES[tone] ?? TONES.neutral}`}>{children}</span>;
}

export function StatusBadge({ status, dict }: { status: string; dict: Dictionary }) {
  const tone = STATUS_TONE[status] ?? "neutral";
  const label = tr(dict, `status.${status}`) === `status.${status}` ? status : tr(dict, `status.${status}`);
  return <Badge tone={tone}>{label}</Badge>;
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[32px]">{title}</h1>
        <span className="mt-2 block h-1 w-12 rounded-full bg-gradient-to-r from-electric to-violet" aria-hidden />
        {subtitle ? <p className="mt-2 max-w-2xl text-sm muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "neutral"
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "neutral" | "blue" | "violet" | "green" | "amber" | "red";
}) {
  const chip: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-white/80",
    blue: "bg-gradient-to-br from-electric to-[#5b8bff] text-white",
    violet: "bg-gradient-to-br from-violet to-[#9b7bff] text-white",
    green: "bg-gradient-to-br from-emerald-500 to-teal-400 text-white",
    amber: "bg-gradient-to-br from-amber-500 to-orange-400 text-white",
    red: "bg-gradient-to-br from-rose-500 to-red-500 text-white"
  };
  const bar: Record<string, string> = {
    neutral: "from-slate-200 to-slate-100 dark:from-white/15 dark:to-white/5",
    blue: "from-electric to-[#6a8dff]",
    violet: "from-violet to-[#a78bfa]",
    green: "from-emerald-500 to-teal-400",
    amber: "from-amber-500 to-orange-400",
    red: "from-rose-500 to-red-500"
  };
  return (
    <div className="card group relative overflow-hidden p-5 transition-shadow duration-300 hover:shadow-glow">
      <span className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${bar[tone]}`} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] muted">{label}</span>
        {icon ? (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-300 group-hover:scale-110 ${chip[tone]}`}>
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-3 text-[26px] font-extrabold leading-none tracking-tight tabular-nums">{value}</div>
      {hint ? <div className="mt-1.5 text-xs muted">{hint}</div> : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="text-sm font-semibold">{title}</div>
      {description ? <p className="max-w-md text-sm muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Alert({ kind = "info", children }: { kind?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const styles: Record<string, string> = {
    info: "border-electric/30 bg-electric-50 text-electric-700 dark:bg-electric/10 dark:text-electric-100",
    success: "border-emerald-300/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    error: "border-rose-300/60 bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    warning: "border-amber-300/60 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[kind]}`}>{children}</div>;
}

export function SectionTitle({ eyebrow, title, subtitle, center }: { eyebrow?: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow ? (
        <div className={"section-eyebrow flex items-center gap-2 " + (center ? "justify-center" : "")}>
          <span className="h-px w-6 bg-gradient-to-r from-electric to-violet" aria-hidden />
          {eyebrow}
        </div>
      ) : null}
      <h2 className="mt-3 text-[2rem] font-extrabold leading-[1.1] tracking-tight sm:text-[2.6rem]">{title}</h2>
      {subtitle ? <p className="mt-4 text-base muted sm:text-lg">{subtitle}</p> : null}
    </div>
  );
}
