import { NextResponse } from "next/server";
import { buildAmortization } from "@/lib/finance";
import { getLoanSettings } from "@/lib/loans";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const settings = await getLoanSettings();

  const amountCents = Math.round(Number(body.amountCents ?? 0));
  const months = Math.round(Number(body.months ?? 0));
  const insuranceMonthlyCents = Math.round(Number(body.insuranceMonthlyCents ?? 0));
  // Taux fixe de la plateforme (2 %), jamais fourni par le client.
  const annualRateBps = settings.annualRateBps;
  const feesCents = Math.round(Number(body.feesCents ?? 0));
  const startDate = typeof body.startDate === "string" && body.startDate ? body.startDate : new Date().toISOString().slice(0, 10);

  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return NextResponse.json({ error: "errors.invalidAmount" }, { status: 400 });
  }
  if (!Number.isFinite(months) || months < 1 || months > 480) {
    return NextResponse.json({ error: "errors.invalidDuration" }, { status: 400 });
  }

  try {
    const res = buildAmortization({
      principalCents: amountCents,
      months,
      annualRateBps,
      insuranceMonthlyCents,
      startDate
    });
    return NextResponse.json({
      quote: {
        principalCents: res.principalCents,
        months: res.months,
        annualRateBps: res.annualRateBps,
        monthlyPaymentCents: res.monthlyPaymentCents,
        totalMonthlyPaymentCents: res.totalMonthlyPaymentCents,
        totalInterestCents: res.totalInterestCents,
        totalInsuranceCents: res.totalInsuranceCents,
        totalRepayableCents: res.totalRepayableCents,
        effectiveAnnualRatePct: res.effectiveAnnualRatePct,
        feesCents,
        costOfCreditCents: res.totalInterestCents + res.totalInsuranceCents + feesCents,
        totalWithFeesCents: res.totalRepayableCents + feesCents
      },
      schedule: res.schedule
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "errors.generic" }, { status: 400 });
  }
}
