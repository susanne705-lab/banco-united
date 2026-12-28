import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { buildAmortization } from "@/lib/finance";
import { getLoanSettings } from "@/lib/loans";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const settings = await getLoanSettings();
  const amountCents = Math.round(Number(body.amountCents ?? 0));
  const months = Math.round(Number(body.months ?? 0));
  // Taux fixe de la plateforme (2 %), jamais fourni par le client.
  const annualRateBps = settings.annualRateBps;
  const insuranceMonthlyCents = Math.round(Number(body.insuranceMonthlyCents ?? 0));

  if (amountCents <= 0 || months < 1 || months > 480) {
    return NextResponse.json({ error: "INVALID_PARAMETERS" }, { status: 400 });
  }

  const res = buildAmortization({ principalCents: amountCents, months, annualRateBps, insuranceMonthlyCents, startDate: new Date() });

  const simulation = await prisma.simulation.create({
    data: {
      userId: user.id,
      amountCents,
      months,
      annualRateBps,
      insuranceMonthlyCents,
      monthlyPaymentCents: res.totalMonthlyPaymentCents,
      totalInterestCents: res.totalInterestCents,
      totalRepayableCents: res.totalRepayableCents,
      label: `${(amountCents / 100).toFixed(2)} € / ${months} m`
    }
  });

  return NextResponse.json({ ok: true, id: simulation.id });
}
