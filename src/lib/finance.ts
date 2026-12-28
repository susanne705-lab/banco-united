/**
 * BANCO UNITED — Moteur financier déterministe.
 *
 * Règles :
 *  - Tous les montants sont manipulés en CENTIMES (entiers) : aucun flottant en sortie.
 *  - Entrées : capital en centimes, taux annuel en points de base (bps), durée en mois.
 *  - Formule d'annuité constante : M = C × t / (1 - (1 + t)^-n), avec t = taux mensuel = TA/12.
 *  - Arrondis par cumul : la somme des intérêts est exactement l'arrondi de la somme exacte
 *    (aucune dérive d'arrondi sur la durée du prêt).
 *  - La dernière échéance solde exactement le capital restant dû.
 *  - Aucune dépendance à l'IA : fonctions pures, testées (tests/finance.test.ts).
 */

export type AmortizationInput = {
  principalCents: number;
  months: number;
  annualRateBps: number;
  insuranceMonthlyCents?: number;
  startDate: string | Date;
  firstPaymentDate?: string | Date;
};

export type ScheduleRow = {
  number: number;
  dueDate: string; // YYYY-MM-DD
  paymentCents: number; // mensualité totale (capital + intérêts + assurance)
  interestCents: number;
  principalCents: number;
  insuranceCents: number;
  balanceCents: number; // capital restant dû après l'échéance
};

export type AmortizationResult = {
  principalCents: number;
  months: number;
  annualRateBps: number;
  monthlyRate: number;
  monthlyPaymentCents: number; // mensualité hors assurance
  insuranceMonthlyCents: number;
  totalMonthlyPaymentCents: number;
  totalInterestCents: number;
  totalInsuranceCents: number;
  totalRepayableCents: number;
  effectiveAnnualRatePct: number | null;
  schedule: ScheduleRow[];
};

export function roundInt(n: number): number {
  return Math.round(n + Number.EPSILON * Math.sign(n));
}

/** Mensualité hors assurance (centimes), arrondie au centime. */
export function computeMonthlyPaymentCents(
  principalCents: number,
  months: number,
  annualRateBps: number
): number {
  if (principalCents <= 0) return 0;
  if (months <= 0) throw new Error("INVALID_MONTHS");
  const t = annualRateBps / 100 / 12 / 100;
  if (t === 0) return roundInt(principalCents / months);
  const factor = Math.pow(1 + t, months);
  return roundInt((principalCents * t * factor) / (factor - 1));
}

function anchoredDate(anchor: Date, anchorDay: number, monthsToAdd: number): Date {
  const d = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + monthsToAdd, 1));
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(anchorDay, lastDay));
  return d;
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function buildAmortization(input: AmortizationInput): AmortizationResult {
  const { principalCents, months, annualRateBps } = input;
  const insurance = input.insuranceMonthlyCents ?? 0;

  if (!Number.isInteger(principalCents) || principalCents <= 0) throw new Error("INVALID_PRINCIPAL");
  if (!Number.isInteger(months) || months < 1 || months > 480) throw new Error("INVALID_MONTHS");
  if (!Number.isInteger(annualRateBps) || annualRateBps < 0 || annualRateBps > 2900) {
    throw new Error("INVALID_RATE");
  }
  if (!Number.isInteger(insurance) || insurance < 0) throw new Error("INVALID_INSURANCE");

  const start = new Date(input.startDate);
  if (Number.isNaN(start.getTime())) throw new Error("INVALID_DATE");
  const anchorDay = start.getUTCDate();
  const first = input.firstPaymentDate ? new Date(input.firstPaymentDate) : anchoredDate(start, anchorDay, 1);
  if (Number.isNaN(first.getTime())) throw new Error("INVALID_DATE");

  const t = annualRateBps / 100 / 12 / 100;
  const monthlyPayment = computeMonthlyPaymentCents(principalCents, months, annualRateBps);
  const exactPayment = t === 0 ? principalCents / months : (principalCents * t * Math.pow(1 + t, months)) / (Math.pow(1 + t, months) - 1);
  const exactTotalInterest = exactPayment * months - principalCents;

  const schedule: ScheduleRow[] = [];
  let balance = principalCents;
  let exactBalance = principalCents;
  let exactCumInterest = 0;
  let roundedCumInterest = 0;

  for (let i = 1; i <= months; i++) {
    const interestExact = exactBalance * t;
    exactCumInterest += interestExact;
    exactBalance = exactBalance * (1 + t) - exactPayment;

    let interest: number;
    let principalPart: number;
    if (i === months) {
      // dernière échéance : solde exact du capital
      const targetCum = roundInt(exactTotalInterest);
      interest = targetCum - roundedCumInterest;
      if (interest < 0) interest = 0;
      principalPart = balance;
      roundedCumInterest += interest;
    } else {
      const targetCum = roundInt(exactCumInterest);
      interest = targetCum - roundedCumInterest;
      roundedCumInterest = targetCum;
      principalPart = monthlyPayment - interest;
      if (principalPart <= 0) throw new Error("NEGATIVE_AMORTIZATION");
      if (principalPart > balance) principalPart = balance;
    }

    balance -= principalPart;
    if (balance < 0) throw new Error("NEGATIVE_BALANCE");

    schedule.push({
      number: i,
      dueDate: toIsoDate(anchoredDate(first, anchorDay, i - 1)),
      paymentCents: principalPart + interest + insurance,
      interestCents: interest,
      principalCents: principalPart,
      insuranceCents: insurance,
      balanceCents: balance
    });
  }

  if (balance !== 0) throw new Error("UNSETTLED_BALANCE");

  const totalInterest = roundedCumInterest;
  const totalInsurance = insurance * months;
  const totalRepayable = principalCents + totalInterest + totalInsurance;

  return {
    principalCents,
    months,
    annualRateBps,
    monthlyRate: t,
    monthlyPaymentCents: monthlyPayment,
    insuranceMonthlyCents: insurance,
    totalMonthlyPaymentCents: monthlyPayment + insurance,
    totalInterestCents: totalInterest,
    totalInsuranceCents: totalInsurance,
    totalRepayableCents: totalRepayable,
    effectiveAnnualRatePct: effectiveAnnualRatePct(
      principalCents,
      schedule.map((r) => r.paymentCents - insurance)
    ),
    schedule
  };
}

/** Taux effectif annuel (TRI annualisé) par bisection. Déterministe. */
export function effectiveAnnualRatePct(principalCents: number, paymentsCents: number[]): number | null {
  if (principalCents <= 0 || paymentsCents.length === 0) return null;
  const total = paymentsCents.reduce((a, b) => a + b, 0);
  if (total <= principalCents) return 0;

  const npv = (rate: number) =>
    -principalCents + paymentsCents.reduce((acc, p, idx) => acc + p / Math.pow(1 + rate, idx + 1), 0);

  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 200 && npv(hi) > 0; k++) hi *= 2;
  if (npv(hi) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  const monthly = (lo + hi) / 2;
  return Number(((Math.pow(1 + monthly, 12) - 1) * 100).toFixed(4));
}

/** Coût total de l'opération : intérêts + assurance + frais (payés comptant). */
export function totalCostOfCredit(params: {
  principalCents: number;
  totalInterestCents: number;
  totalInsuranceCents: number;
  feesCents: number;
}) {
  const { principalCents, totalInterestCents, totalInsuranceCents, feesCents } = params;
  return {
    totalInterestCents,
    totalInsuranceCents,
    feesCents,
    totalRepayableCents: principalCents + totalInterestCents + totalInsuranceCents + feesCents,
    costOfCreditCents: totalInterestCents + totalInsuranceCents + feesCents
  };
}
