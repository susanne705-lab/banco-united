import type { AdminUser, Role } from "@prisma/client";

export const PERMISSIONS = {
  "stats.view": "Consulter les statistiques",
  "clients.view": "Consulter les clients",
  "clients.edit": "Modifier un client",
  "kyc.view": "Consulter les dossiers KYC",
  "kyc.review": "Valider ou rejeter un dossier KYC",
  "loans.view": "Consulter les demandes de financement",
  "loans.review": "Mettre une demande en analyse / demander des documents",
  "loans.decide": "Approuver ou refuser une demande",
  "contracts.view": "Consulter les contrats",
  "disbursements.view": "Consulter les décaissements",
  "disbursements.authorize": "Autoriser un décaissement",
  "disbursements.execute": "Exécuter un transfert",
  "repayments.view": "Consulter les échéances et remboursements",
  "repayments.manage": "Gérer les impayés et régularisations",
  "cards.view": "Consulter les cartes",
  "cards.manage": "Gérer les cartes (blocage, limites)",
  "fees.view": "Consulter les frais",
  "fees.manage": "Configurer les frais",
  "invoices.view": "Consulter les factures",
  "documents.view": "Consulter les documents",
  "documents.manage": "Générer, valider et envoyer des documents",
  "messages.view": "Consulter la messagerie",
  "messages.reply": "Répondre aux messages",
  "ai.use": "Utiliser BANCO UNITED AI",
  "settings.manage": "Modifier les paramètres système",
  "audit.view": "Consulter le journal d'audit",
  "team.manage": "Gérer l'équipe et les rôles"
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

const VIEW_ONLY = ALL_PERMISSIONS.filter((p) => p.endsWith(".view"));

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS.filter((p) => p !== "team.manage"),
  CREDIT_OFFICER: [
    "stats.view",
    "clients.view",
    "kyc.view",
    "kyc.review",
    "loans.view",
    "loans.review",
    "loans.decide",
    "contracts.view",
    "documents.view",
    "documents.manage",
    "messages.view",
    "messages.reply",
    "ai.use"
  ],
  FINANCE_OFFICER: [
    "stats.view",
    "clients.view",
    "loans.view",
    "contracts.view",
    "disbursements.view",
    "disbursements.authorize",
    "disbursements.execute",
    "repayments.view",
    "repayments.manage",
    "fees.view",
    "fees.manage",
    "invoices.view",
    "cards.view",
    "documents.view",
    "documents.manage"
  ],
  SUPPORT_AGENT: [
    "clients.view",
    "kyc.view",
    "loans.view",
    "messages.view",
    "messages.reply",
    "documents.view",
    "cards.view",
    "disbursements.view",
    "repayments.view"
  ],
  AUDITOR: [...VIEW_ONLY]
};

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super administrateur",
  ADMIN: "Administrateur",
  CREDIT_OFFICER: "Agent de crédit",
  FINANCE_OFFICER: "Agent financier",
  SUPPORT_AGENT: "Agent support",
  AUDITOR: "Auditeur"
};

export function permissionsFor(admin: Pick<AdminUser, "permissions"> & { role: Pick<Role, "key"> }): Set<Permission> {
  const base = ROLE_PERMISSIONS[admin.role.key] ?? [];
  const extra = (admin.permissions ?? []).filter((p): p is Permission =>
    (ALL_PERMISSIONS as string[]).includes(p)
  );
  return new Set<Permission>([...base, ...extra]);
}

export function can(admin: Pick<AdminUser, "permissions"> & { role: Pick<Role, "key"> }, permission: Permission): boolean {
  return permissionsFor(admin).has(permission);
}
