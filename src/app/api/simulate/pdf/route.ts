import { buildAmortization } from "@/lib/finance";
import { amortizationPdf } from "@/lib/pdf";
import { getLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { getLoanSettings } from "@/lib/loans";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const amountCents = Math.round(Number(url.searchParams.get("amount") ?? 0));
  const months = Math.round(Number(url.searchParams.get("months") ?? 0));
  // Taux fixe de la plateforme (2 %), jamais fourni par le client.
  const annualRateBps = (await getLoanSettings()).annualRateBps;
  const insuranceMonthlyCents = Math.round(Number(url.searchParams.get("insurance") ?? 0));
  const feesCents = Math.round(Number(url.searchParams.get("fees") ?? 0));
  const startDate = url.searchParams.get("start") ?? new Date().toISOString().slice(0, 10);

  if (!amountCents || !months || amountCents < 0 || months < 1 || months > 480) {
    return new Response("INVALID_PARAMETERS", { status: 400 });
  }

  const locale = await getLocale();
  const user = await getCurrentUser();

  const result = buildAmortization({
    principalCents: amountCents,
    months,
    annualRateBps,
    insuranceMonthlyCents,
    startDate
  });

  const pdf = await amortizationPdf({
    locale,
    reference: "SIM-" + new Date().toISOString().slice(0, 10).replace(/-/g, ""),
    clientLines: user ? [`${user.firstName} ${user.lastName}`, user.email] : [],
    result,
    feesCents
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="banco-united-simulation.pdf"`,
      "Cache-Control": "no-store"
    }
  });
}
