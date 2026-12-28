import { describe, expect, it } from "vitest";
import { buildAmortization, computeMonthlyPaymentCents, effectiveAnnualRatePct } from "@/lib/finance";

describe("moteur financier — exemple de référence", () => {
  const res = buildAmortization({
    principalCents: 5_000_000,
    months: 24,
    annualRateBps: 200,
    insuranceMonthlyCents: 0,
    startDate: "2026-01-15"
  });

  it("mensualité = 2 127,01 €", () => {
    expect(res.monthlyPaymentCents).toBe(212701);
  });

  it("total des intérêts = 1 048,32 €", () => {
    expect(res.totalInterestCents).toBe(104832);
  });

  it("total à rembourser = 51 048,32 €", () => {
    expect(res.totalRepayableCents).toBe(5_104_832);
  });

  it("le capital est soldé exactement à la dernière échéance", () => {
    expect(res.schedule).toHaveLength(24);
    expect(res.schedule[res.schedule.length - 1].balanceCents).toBe(0);
    expect(res.schedule.reduce((a, r) => a + r.principalCents, 0)).toBe(5_000_000);
  });

  it("chaîne d'équilibre : solde(i) = solde(i-1) - capital(i)", () => {
    let bal = 5_000_000;
    for (const row of res.schedule) {
      expect(row.principalCents + row.interestCents).toBe(row.paymentCents);
      bal -= row.principalCents;
      expect(row.balanceCents).toBe(bal);
      expect(row.balanceCents).toBeGreaterThanOrEqual(0);
    }
  });

  it("dates d'échéance mensuelles correctes", () => {
    expect(res.schedule[0].dueDate).toBe("2026-02-15");
    expect(res.schedule[23].dueDate).toBe("2028-01-15");
  });

  it("déterminisme : deux appels donnent le même résultat", () => {
    const again = buildAmortization({
      principalCents: 5_000_000,
      months: 24,
      annualRateBps: 200,
      startDate: "2026-01-15"
    });
    expect(again).toEqual(res);
  });
});

describe("cas limites", () => {
  it("taux 0 % : mensualité = capital / durée", () => {
    const r = buildAmortization({ principalCents: 120000, months: 12, annualRateBps: 0, startDate: "2026-01-01" });
    expect(r.monthlyPaymentCents).toBe(10000);
    expect(r.totalInterestCents).toBe(0);
    expect(r.schedule[r.schedule.length - 1].balanceCents).toBe(0);
  });

  it("1 seule échéance solde capital + intérêts", () => {
    const r = buildAmortization({ principalCents: 100000, months: 1, annualRateBps: 1200, startDate: "2026-01-01" });
    expect(r.schedule).toHaveLength(1);
    expect(r.schedule[0].principalCents).toBe(100000);
    expect(r.schedule[0].interestCents).toBe(1000);
  });

  it("assurance mensuelle ajoutée à chaque échéance", () => {
    const r = buildAmortization({
      principalCents: 1_000_000,
      months: 12,
      annualRateBps: 200,
      insuranceMonthlyCents: 2500,
      startDate: "2026-01-01"
    });
    expect(r.totalInsuranceCents).toBe(30000);
    for (const row of r.schedule) expect(row.insuranceCents).toBe(2500);
    expect(r.totalRepayableCents).toBe(1_000_000 + r.totalInterestCents + 30000);
  });

  it("rejette les entrées invalides", () => {
    expect(computeMonthlyPaymentCents(0, 12, 300)).toBe(0);
    expect(() => buildAmortization({ principalCents: -1, months: 12, annualRateBps: 200, startDate: "2026-01-01" })).toThrow();
    expect(() => buildAmortization({ principalCents: 100, months: 0, annualRateBps: 200, startDate: "2026-01-01" })).toThrow();
    expect(() => buildAmortization({ principalCents: 100, months: 12, annualRateBps: 9999, startDate: "2026-01-01" })).toThrow();
  });

  it("dates de fin de mois gérées (31 janv → 28 févr)", () => {
    const r = buildAmortization({ principalCents: 100000, months: 3, annualRateBps: 200, startDate: "2026-01-31" });
    expect(r.schedule[0].dueDate).toBe("2026-02-28");
    expect(r.schedule[1].dueDate).toBe("2026-03-31");
  });

  it("taux effectif annuel proche du nominal quand pas de frais", () => {
    const r = buildAmortization({ principalCents: 5_000_000, months: 24, annualRateBps: 200, startDate: "2026-01-15" });
    expect(r.effectiveAnnualRatePct!).toBeGreaterThan(2.0);
    expect(r.effectiveAnnualRatePct!).toBeLessThan(2.1);
  });

  it("grand montant sur longue durée : pas de dérive d'arrondi", () => {
    const r = buildAmortization({ principalCents: 10_000_000_000, months: 360, annualRateBps: 350, startDate: "2026-01-01" });
    expect(r.schedule[r.schedule.length - 1].balanceCents).toBe(0);
    expect(r.schedule.reduce((a, x) => a + x.principalCents, 0)).toBe(10_000_000_000);
  });
});

describe("effectiveAnnualRatePct", () => {
  it("taux effectif d'un remboursement en 12 mensualités de 91,67 € pour 1 000 €", () => {
    // TRI mensuel ≈ 1,50 % → annualisé ≈ 19,54 %
    expect(effectiveAnnualRatePct(100000, new Array(12).fill(9167))).toBeCloseTo(19.54, 0);
  });
});
