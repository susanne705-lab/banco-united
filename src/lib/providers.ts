import "server-only";
import crypto from "node:crypto";
import { reference } from "@/lib/utils";

/**
 * Couche d'intégration des partenaires externes.
 *
 * Chaque adaptateur possède une implémentation "test" déterministe et un point
 * d'extension pour un partenaire réel (clé API via variables d'environnement).
 * Aucun appel réel n'est effectué tant que le fournisseur n'est pas configuré.
 * Aucune confirmation n'est inventée : le statut renvoyé est celui de l'adaptateur.
 */

export type ProviderResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string };

function configured(name: string): boolean {
  const value = process.env[name]?.trim();
  return !!value && value !== "test";
}

// ------------------------------------------------------------- paiements (SCT / ACH)

export type TransferRequest = {
  amountCents: number;
  destination: string;
  reference: string;
  currency?: string;
  holderName?: string;
};

export type TransferResult = {
  providerRef: string;
  status: "SUCCEEDED" | "PROCESSING" | "FAILED";
  message?: string;
};

export async function createPayout(req: TransferRequest): Promise<ProviderResult<TransferResult>> {
  if (req.amountCents <= 0) return { ok: false, error: "INVALID_AMOUNT" };
  if (!req.destination || req.destination.trim().length < 4) return { ok: false, error: "INVALID_DESTINATION" };

  if (configured("PAYMENT_API_KEY")) {
    // Point d'intégration réel : POST vers l'API du prestataire de paiement.
    return { ok: false, error: "PAYMENT_PROVIDER_NOT_IMPLEMENTED" };
  }

  return {
    ok: true,
    data: { providerRef: reference("PAY"), status: "SUCCEEDED", message: "test-environment" }
  };
}

export async function chargePayment(req: {
  amountCents: number;
  methodToken: string;
  reference: string;
}): Promise<ProviderResult<{ providerRef: string; status: "SUCCEEDED" | "FAILED"; failureReason?: string }>> {
  if (req.amountCents <= 0) return { ok: false, error: "INVALID_AMOUNT" };

  if (configured("PAYMENT_API_KEY")) {
    return { ok: false, error: "PAYMENT_PROVIDER_NOT_IMPLEMENTED" };
  }

  // En environnement de test, un jeton préfixé "fail" simule un refus du prestataire.
  if (req.methodToken.startsWith("tok_fail")) {
    return {
      ok: true,
      data: { providerRef: reference("CHG"), status: "FAILED", failureReason: "INSUFFICIENT_FUNDS" }
    };
  }
  return { ok: true, data: { providerRef: reference("CHG"), status: "SUCCEEDED" } };
}

// ------------------------------------------------------------- émetteur de cartes

export async function issueVirtualCard(req: {
  tier: "FREE" | "PREMIUM";
  holderName: string;
}): Promise<ProviderResult<{ providerRef: string; last4: string }>> {
  if (configured("CARD_ISSUER_API_KEY")) {
    return { ok: false, error: "CARD_ISSUER_NOT_IMPLEMENTED" };
  }
  // Le numéro complet n'est jamais généré ni stocké : seule une terminaison de
  // référence est produite, à but d'affichage.
  const last4 = String(crypto.randomInt(0, 10000)).padStart(4, "0");
  return { ok: true, data: { providerRef: reference(req.tier === "PREMIUM" ? "CRDP" : "CRDF"), last4 } };
}

// ------------------------------------------------------------- KYC

export async function submitKycCheck(req: {
  userId: string;
  type: string;
  fileName: string;
}): Promise<ProviderResult<{ providerRef: string; status: "PENDING" }>> {
  if (configured("KYC_API_KEY")) {
    return { ok: false, error: "KYC_PROVIDER_NOT_IMPLEMENTED" };
  }
  return { ok: true, data: { providerRef: reference("KYC"), status: "PENDING" } };
}
