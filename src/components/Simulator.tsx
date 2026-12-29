"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Download, Printer, Save, ArrowRight, Info, Lock } from "lucide-react";
import { useT, useLocale } from "@/components/LocaleProvider";
import CountUp from "@/components/CountUp";

type Row = {
  number: number;
  dueDate: string;
  paymentCents: number;
  interestCents: number;
  principalCents: number;
  insuranceCents: number;
  balanceCents: number;
};

type Quote = {
  principalCents: number;
  months: number;
  annualRateBps: number;
  monthlyPaymentCents: number;
  totalMonthlyPaymentCents: number;
  totalInterestCents: number;
  totalInsuranceCents: number;
  totalRepayableCents: number;
  effectiveAnnualRatePct: number | null;
  feesCents: number;
  costOfCreditCents: number;
  totalWithFeesCents: number;
};

const money = (cents: number, locale: string) =>
  new Intl.NumberFormat(locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : locale === "es" ? "es-ES" : "en-GB", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);

export default function Simulator({
  defaultRateBps,
  minAmount = 1000,
  maxAmount = 100000,
  minMonths = 6,
  maxMonths = 84,
  initialAmount = 50000,
  initialMonths = 24,
  isLoggedIn = false,
  compact = false,
  applicationFeeBps = 200
}: {
  defaultRateBps: number;
  applicationFeeBps?: number;
  minAmount?: number;
  maxAmount?: number;
  minMonths?: number;
  maxMonths?: number;
  initialAmount?: number;
  initialMonths?: number;
  isLoggedIn?: boolean;
  compact?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const moneyFmt = useCallback((c: number) => money(c, locale), [locale]);

  const [amount, setAmount] = useState(initialAmount);
  const [months, setMonths] = useState(initialMonths);
  // Taux fixe de la plateforme (2 %) : non modifiable par le client.
  const rate = defaultRateBps / 100;
  const [insurance, setInsurance] = useState(0);
  const [fees, setFees] = useState(() => Number(((initialAmount * applicationFeeBps) / 10000).toFixed(2)));
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Frais de dossier fixés par la plateforme : pourcentage du montant financé.
  useEffect(() => {
    setFees(Number(((amount * applicationFeeBps) / 10000).toFixed(2)));
  }, [amount, applicationFeeBps]);

  const [quote, setQuote] = useState<Quote | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const compute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents: Math.round(amount * 100),
          months,
          annualRateBps: Math.round(rate * 100),
          insuranceMonthlyCents: Math.round(insurance * 100),
          feesCents: Math.round(fees * 100),
          startDate
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "errors.generic");
        setQuote(null);
        setRows([]);
      } else {
        setQuote(data.quote);
        setRows(data.schedule);
      }
    } catch {
      setError("errors.generic");
    }
    setLoading(false);
  }, [amount, months, rate, insurance, fees, startDate]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (amount > 0 && months >= 1) compute();
    }, 220);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [compute, amount, months]);

  const visibleRows = useMemo(() => (showAll ? rows : rows.slice(0, 12)), [rows, showAll]);

  const saveSimulation = async () => {
    setSavedMsg(null);
    const res = await fetch("/api/simulate/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountCents: Math.round(amount * 100),
        months,
        annualRateBps: Math.round(rate * 100),
        insuranceMonthlyCents: Math.round(insurance * 100)
      })
    });
    if (res.ok) setSavedMsg(t("common.saved"));
    else setSavedMsg(t("common.error"));
  };

  const pdfHref = `/api/simulate/pdf?amount=${Math.round(amount * 100)}&months=${months}&rate=${Math.round(rate * 100)}&insurance=${Math.round(insurance * 100)}&fees=${Math.round(fees * 100)}&start=${startDate}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      {/* ---------- Formulaire */}
      <div className="card p-5 sm:p-6">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="sim-amount">{t("simulator.amount")}</label>
            <div className="relative">
              <input
                id="sim-amount"
                type="number"
                min={minAmount}
                max={maxAmount}
                step={500}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="input pr-9 text-base font-semibold"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm muted">€</span>
            </div>
            <input
              type="range"
              min={minAmount}
              max={maxAmount}
              step={500}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="mt-2 w-full accent-[#3563F5]"
              aria-label={t("simulator.amount")}
            />
            <div className="mt-1 flex justify-between text-[11px] muted">
              <span>{moneyFmt(minAmount * 100)}</span>
              <span>{moneyFmt(maxAmount * 100)}</span>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="sim-months">{t("simulator.duration")}</label>
            <div className="flex items-center gap-2">
              <input
                id="sim-months"
                type="number"
                min={minMonths}
                max={maxMonths}
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="input text-base font-semibold"
              />
              <span className="text-sm muted">{t("common.month")}</span>
            </div>
            <input
              type="range"
              min={minMonths}
              max={maxMonths}
              step={1}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="mt-2 w-full accent-[#3563F5]"
              aria-label={t("simulator.duration")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="sim-rate">{t("simulator.rate")}</label>
              <div className="relative">
                <input
                  id="sim-rate"
                  type="number"
                  value={rate}
                  readOnly
                  disabled
                  tabIndex={-1}
                  aria-readonly="true"
                  className="input cursor-not-allowed bg-soft pr-9 opacity-80"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-sm muted">
                  <Lock size={12} aria-hidden="true" /> %
                </span>
              </div>
              <p className="mt-1 text-[11px] muted">{t("simulator.rateFixed")}</p>
            </div>
            <div>
              <label className="label" htmlFor="sim-start">{t("simulator.startDate")}</label>
              <input id="sim-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="sim-ins">{t("simulator.insurance")}</label>
              <input
                id="sim-ins"
                type="number"
                min={0}
                step={1}
                value={insurance}
                onChange={(e) => setInsurance(Number(e.target.value))}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="sim-fees">{t("simulator.fees")}</label>
              <div className="relative">
                <input
                  id="sim-fees"
                  type="number"
                  value={fees}
                  readOnly
                  disabled
                  tabIndex={-1}
                  aria-readonly="true"
                  className="input cursor-not-allowed bg-soft pr-9 opacity-80"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-sm muted">
                  <Lock size={12} aria-hidden="true" /> €
                </span>
              </div>
              <p className="mt-1 text-[11px] muted">{t("simulator.feesFixed").replace("{pct}", String(applicationFeeBps / 100))}</p>
            </div>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-1.5 text-[11px] muted">
          <Info size={13} className="mt-0.5 shrink-0" />
          {t("simulator.indicative")}
        </p>
      </div>

      {/* ---------- Résultats */}
      <div className="space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-sm text-rose-700">{t(error)}</div>
        ) : null}

        <div className="card overflow-hidden">
          <div className="grid gap-1 border-b border-default hero-glow px-5 py-5 sm:px-6 sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide muted">{t("simulator.monthly")}</div>
              <div className="mt-1 text-4xl font-extrabold tracking-tight text-electric tabular-nums">
                {quote ? <CountUp valueCents={quote.totalMonthlyPaymentCents} locale={locale} /> : loading ? "…" : "—"}
              </div>
              <div className="mt-1 text-xs muted">
                {t("simulator.rate")} {(rate || 0).toFixed(2)} % · {months} {t("common.month")}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:justify-items-end">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide muted">{t("simulator.totalInterest")}</div>
                <div className="mt-1 text-base font-bold tabular-nums">{quote ? <CountUp valueCents={quote.totalInterestCents} locale={locale} /> : "—"}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide muted">{t("simulator.totalRepayable")}</div>
                <div className="mt-1 text-base font-bold tabular-nums">{quote ? <CountUp valueCents={quote.totalWithFeesCents} locale={locale} /> : "—"}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 px-5 py-4 text-sm sm:grid-cols-4 sm:px-6">
            <div>
              <div className="text-[11px] uppercase tracking-wide muted">{t("simulator.amount")}</div>
              <div className="font-semibold tabular-nums">{moneyFmt(Math.round(amount * 100))}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide muted">{t("simulator.totalInsurance")}</div>
              <div className="font-semibold tabular-nums">{quote ? moneyFmt(quote.totalInsuranceCents) : "—"}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide muted">{t("simulator.fees")}</div>
              <div className="font-semibold tabular-nums">{moneyFmt(Math.round(fees * 100))}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide muted">{t("simulator.effectiveRate")}</div>
              <div className="font-semibold tabular-nums">
                {quote?.effectiveAnnualRatePct != null ? `${quote.effectiveAnnualRatePct.toFixed(2)} %` : "—"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-default px-5 py-4 no-print sm:px-6">
            <a href={pdfHref} className="btn-secondary btn-sm" target="_blank" rel="noreferrer" aria-disabled={!quote}>
              <Download size={14} /> {t("simulator.exportPdf")}
            </a>
            <button type="button" className="btn-secondary btn-sm" onClick={() => window.print()} disabled={!quote}>
              <Printer size={14} /> {t("simulator.print")}
            </button>
            {isLoggedIn ? (
              <button type="button" className="btn-secondary btn-sm" onClick={saveSimulation} disabled={!quote}>
                <Save size={14} /> {t("simulator.saveSimulation")}
              </button>
            ) : null}
            {isLoggedIn ? (
              <Link href={`/dashboard/loans/new?amount=${Math.round(amount * 100)}&months=${months}`} className="btn-primary btn-sm ml-auto">
                {t("simulator.applyNow")} <ArrowRight size={14} />
              </Link>
            ) : (
              <Link href="/register" className="btn-primary btn-sm ml-auto">
                {t("simulator.applyNow")} <ArrowRight size={14} />
              </Link>
            )}
          </div>
          {savedMsg ? <div className="px-5 pb-4 text-xs text-emerald-600 sm:px-6">{savedMsg}</div> : null}
        </div>

        {/* ---------- Échéancier */}
        {!compact ? (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-default px-5 py-4 sm:px-6">
              <h3 className="text-sm font-bold">{t("simulator.schedule")}</h3>
              <span className="text-xs muted">{rows.length} {t("common.month")}</span>
            </div>
            <div className="table-wrap border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("simulator.number")}</th>
                    <th>{t("simulator.dueDate")}</th>
                    <th className="text-right">{t("simulator.payment")}</th>
                    <th className="text-right">{t("simulator.interest")}</th>
                    <th className="text-right">{t("simulator.principal")}</th>
                    <th className="text-right">{t("simulator.insuranceCol")}</th>
                    <th className="text-right">{t("simulator.balance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((r) => (
                    <tr key={r.number} className="tabular-nums">
                      <td className="muted">{r.number}</td>
                      <td className="whitespace-nowrap">{r.dueDate.split("-").reverse().join("/")}</td>
                      <td className="text-right font-medium">{moneyFmt(r.paymentCents)}</td>
                      <td className="text-right">{moneyFmt(r.interestCents)}</td>
                      <td className="text-right">{moneyFmt(r.principalCents)}</td>
                      <td className="text-right muted">{moneyFmt(r.insuranceCents)}</td>
                      <td className="text-right font-medium">{moneyFmt(r.balanceCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 12 ? (
              <div className="border-t border-default px-5 py-3 text-center sm:px-6">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? "−" : "+"} {Math.max(rows.length - 12, 0)} {t("common.month")}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
