# BANCO UNITED — Your Financial Future, United.

Plateforme européenne de financement et de services financiers numériques.
Application **Full Stack** (Next.js 15 App Router + TypeScript + Prisma + PostgreSQL),
multilingue (FR / EN / ES / DE), avec site public, espace client, console
d'administration, moteur financier déterministe, génération de documents PDF,
messagerie, cartes virtuelles, décaissements, remboursements et assistant IA
d'administration.

> ⚠️ **Environnement de test** : aucun mouvement financier réel n'est exécuté.
> Les prestataires externes (paiement, émetteur de cartes, KYC, email) sont
> raccordés via des adaptateurs `test` déterministes (voir `src/lib/providers.ts`).
> Aucun numéro de carte complet n'est généré ni stocké.

---

## 1. Démarrage rapide

Prérequis : Node.js 20+, PostgreSQL 14+ (un PostgreSQL embarqué est fourni pour le développement).

```bash
npm install
npm run pg:start            # PostgreSQL local (port 54329) — optionnel si vous avez déjà une base
npx prisma db push          # schéma
npm run db:seed             # rôles, équipe admin, paramètres, client de démonstration
npm run dev                 # http://localhost:3000
```

Comptes créés par le seed (environnement de test uniquement) :

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Super administrateur | `superadmin@banco-united.eu` | `Admin1234!` |
| Agent de crédit | `credit@banco-united.eu` | `Admin1234!` |
| Agent financier | `finance@banco-united.eu` | `Admin1234!` |
| Agent support | `support@banco-united.eu` | `Admin1234!` |
| Auditeur | `auditor@banco-united.eu` | `Admin1234!` |
| Client de démonstration | `demo@banco-united.eu` | `Demo1234!` |

Console d'administration : `/admin/login` · Espace client : `/login`

## 2. Vérifications

```bash
npm test                                             # 15 tests du moteur financier (Vitest)
npm run typecheck                                    # TypeScript strict
npm run build                                        # build de production
npx tsx --conditions=react-server scripts/e2e.ts     # parcours complet de bout en bout
```

Le script E2E exécute : inscription → KYC → demande de prêt → analyse → approbation
→ signature → décaissement → remboursement (succès + échec + retard) → refus → IA
→ génération de document PDF.

## 3. Architecture

```
prisma/schema.prisma        25+ entités PostgreSQL (users, kyc, loans, schedules, payments,
                            disbursements, cards, fees, invoices, documents, conversations,
                            messages, notifications, ai_*, admin, rôles, audit, settings…)
src/lib/finance.ts          Moteur financier déterministe (centimes entiers, annuité constante)
src/lib/loans.ts            Cycle de vie du financement (brouillon → … → remboursé)
src/lib/ai.ts               BANCO UNITED AI : extraction déterministe + moteur + documents
src/lib/pdf.ts              Documents PDF (échéancier, proposition, contrat, facture)
src/lib/auth.ts             Mots de passe (bcrypt), sessions, TOTP 2FA, AES-GCM (secrets 2FA)
src/lib/rbac.ts             6 rôles, 26 permissions granulaires
src/lib/i18n.shared.ts      Dictionnaires FR/EN/ES/DE (487 clés, parité vérifiée)
src/app/(auth)/             Connexion, inscription, mot de passe oublié, 2FA, vérifications
src/app/dashboard/          Espace client (14 rubriques)
src/app/admin/(console)/    Console d'administration (14 modules)
src/app/api/                Simulation, export PDF, téléchargement sécurisé des documents
src/messages/*.json         Traductions (fr, en, es, de)
tests/                      Tests unitaires du moteur financier
scripts/                    PostgreSQL local, E2E, sessions de test
```

### Moteur financier

- Formule : `M = C × t / (1 − (1 + t)^−n)` avec `t = TA / 12`.
- Tous les montants en **centimes entiers** ; arrondis par cumul (aucune dérive).
- La dernière échéance solde exactement le capital restant dû (vérifié par test).
- Exemple de référence : 50 000 € / 24 mois / 2 % → **2 127,01 €**, intérêts **1 048,32 €**, total **51 048,32 €**.
- Aucune dépendance à l'IA : l'assistant IA appelle ce moteur et n'invente aucun chiffre.

### Sécurité et conformité

- Sessions opaques (jeton aléatoire 256 bits, **hash SHA-256 en base**), cookie `HttpOnly`, `SameSite=Lax`.
- Mots de passe bcrypt (coût 10), politique 8 caractères minimum, réinitialisation par jeton à usage unique.
- 2FA TOTP (RFC 6238) : secret chiffré AES-256-GCM, jamais renvoyé au client après activation.
- Cloisonnement des données : chaque requête client filtre sur `userId` (vérifié : un client ne peut pas lire le dossier d'un autre → 403/404).
- RBAC administrateur + journal d'audit horodaté (acteur, action, entité, IP).
- Tokenisation des moyens de paiement : seul un jeton et les 4 derniers chiffres sont conservés.
- En-têtes de sécurité (`X-Frame-Options`, `CSP` de base, `HSTS`, `Referrer-Policy`, `Permissions-Policy`).
- Stockage documentaire hors base (`.storage/`), accès contrôlé par API.

### Internationalisation

- Langue par défaut : français ; détection via `Accept-Language` à la première visite, puis cookie `bu_lang`.
- Sélecteur de langue sur toutes les pages publiques, l'espace client et l'administration.
- Traduction des pages, du dashboard, des notifications et des emails ; documents PDF générés dans la langue du client (`fr`, `en`, `es`, `de`).

## 4. Parcours fonctionnel

1. **Site public** : hero, solutions, prêts, cartes virtuelles, simulateur, 3 étapes,
   avantages, sécurité, FAQ, contact, footer (mentions légales, confidentialité RGPD, CGU).
2. **Simulateur** : calcul instantané, tableau d'amortissement, export PDF, impression,
   enregistrement de l'historique (client connecté).
3. **Compte** : inscription complète, vérification email/téléphone par code, 2FA, sessions.
4. **Prêt** : brouillon → soumission → assurance (formulaire + attestation) → analyse →
   approbation/refus (décideur humain) → contrat → signature → contrat signé renvoyé →
   frais → choix du moyen de réception → décaissement (autorisation puis exécution par un
   agent financier) → échéancier → remboursements.
5. **Frais** : frais de dossier fixes de **265 €**, jamais déduits du prêt. Le client
   dépose le montant sur son compte (dépôt immédiat depuis un moyen de paiement vérifié)
   puis règle les frais depuis ce solde. L'administration peut ajouter des frais
   complémentaires pour un document (mentionnés dans la discussion du dossier) ;
   tant qu'un frais est dû, le décaissement reste bloqué. L'administration peut annuler
   un frais. Le montant du prêt est versé en totalité.
6. **Cartes** : Free (0 €) / Premium (50 €, facture + frais), activation, blocage, limites.
7. **Moyens de paiement** : ajout, vérification, moyen principal, suppression, dépôt.
8. **Messagerie et support** : conversations client/administration, tickets, notifications.
9. **Administration** : statistiques, clients, KYC, prêts, décaissements, remboursements,
   cartes, frais/factures, documents, messagerie, IA, paramètres (taux + frais), audit, équipe.
10. **BANCO UNITED AI** : analyse d'une demande, paramètres identifiés, informations
   manquantes, résultat du moteur, génération de documents (proposition, échéancier,
   détail des frais, liste des justificatifs, récapitulatif, projet de contrat) avec
   cycle de statuts (brouillon → validé → envoyé → archivé). L'IA n'approuve jamais,
   ne fixe pas les frais et n'envoie rien sans validation humaine.

## 5. Ce qui reste à raccorder pour une mise en production

| Sujet | État | Point d'intégration |
| --- | --- | --- |
| Prestataire de paiement (SCT, prélèvements) | Adaptateur `test` | `src/lib/providers.ts` (`PAYMENT_API_KEY`) |
| Émetteur de cartes agréé | Adaptateur `test` | `src/lib/providers.ts` (`CARD_ISSUER_API_KEY`) |
| Fournisseur KYC/LCB-FT | Adaptateur `test` | `src/lib/providers.ts` (`KYC_API_KEY`) |
| Envoi d'emails (SMTP) | File d'attente `EmailOutbox` | `src/lib/notify.ts` (`SMTP_HOST`) |
| Fournisseur LLM | Analyse déterministe interne | `src/lib/ai.ts` (`AI_PROVIDER`) |
| Statuts réglementaires (agrément courtier/IFP) | À documenter pays par pays | — |
| Cadencement des échéances (cron) | `refreshOverdueLoans()` exposée | `/admin/repayments → « Actualiser les retards »` |

Voir `docs/STATUS.md` pour la correspondance point par point avec le cahier des charges.

## 6. Médias du site

- public/media/decouvrir-banco-united.mp4 — vidéo d'explication (13 s, 1280×720, H.264, sans son), section « BANCO UNITED en 13 secondes » sur la page d'accueil. Assemblage de captures réelles de la plateforme (simulateur, cartes) avec ffmpeg.
- public/media/hero-ambiance.mp4 — boucle d'ambiance (4 s) affichée en fond du hero en thème sombre.
- public/media/apercu-simulateur.webp, apercu-cartes.webp, apercu-site.webp — aperçus encadrés (captures réelles) utilisés sur /loans, /cards et la page d'accueil.
- public/media/poster-decouvrir.jpg — image d'attente de la vidéo.

Tous ces médias sont des captures de l'application de test (pas de maquettes ni de chiffres inventés) ; les textes alternatifs et la légende sont traduits dans les 4 langues.

## Crédits photos

Les photos de l'équipe (public/media/equipe-*.webp) proviennent d'Unsplash (licence Unsplash, utilisation libre, y compris commerciale). Les illustrations illu-*.webp et les captures d'écran de la plateforme sont originales.
