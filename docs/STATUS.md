# BANCO UNITED — État de livraison face au cahier des charges

Document de suivi point par point. Chaque section du cahier des charges est
confrontée à ce qui est **livré et vérifié**, à ce qui est **raccordable à un
prestataire réel**, et à ce qui reste **à faire** avant une mise en production.

Légende : ✅ livré et vérifié · 🟡 livré avec un adaptateur de test (à raccorder
à un partenaire réel) · ⬜ non commencé.

Environnement de test : aucun mouvement financier réel, aucun numéro de carte
complet, aucun envoi d'email réel.

---

## 1. Identité et positionnement — ✅

- Marque, logotype, slogan « Your Financial Future, United. » dans l'en-tête,
  le footer, les PDF, les emails et les métadonnées.
- Charte : #101828 (encre), #3563F5 (électrique), #7657E8 (violet), neutres.
- Analyse concurrentielle : non traitée (hors livrable technique).

## 2. Architecture multilingue — ✅

- 4 langues : FR (défaut), EN, ES, DE. 487 clés, parité vérifiée.
- Détection `Accept-Language` à la première visite, puis cookie `bu_lang`.
- Sélecteur de langue sur le site public, l'espace client et l'administration.
- `/admin` et `/dashboard` suivent la langue choisie ; documents PDF et modèles
  d'emails déclinés dans les 4 langues.
- Fichiers : `src/messages/{fr,en,es,de}.json`, `src/lib/i18n.shared.ts`.

## 3. Site internet public — ✅

Toutes les rubriques demandées sont présentes et reliées :
présentation, solutions financières, prêts, cartes virtuelles, simulateur,
fonctionnement en 3 étapes, avantages, sécurité et protection, FAQ, contact,
footer complet (mentions légales, confidentialité, CGU, langue, contact).

## 4. Inscription et authentification — ✅

- Inscription complète (identité, adresse, téléphone, profession, revenus).
- Vérification email et téléphone par code à usage unique.
- Mot de passe oublié avec jeton à usage unique et expiration.
- 2FA TOTP (RFC 6238), secret chiffré AES-256-GCM, codes de secours non générés (⬜ à ajouter).
- Sessions opaques, cookie `HttpOnly`, expiration, révocation.
- Messages d'erreur sans fuite d'information (réponse identique pour un email inconnu).

## 5. Système de prêts — ✅

État complet : brouillon → soumis → en analyse → documents demandés → approuvé
ou refusé → contrat → signé → décaissement → actif → remboursé / en retard.
- Demande de financement avec montant, durée, objet, situation.
- Décision humaine, motif obligatoire en cas de refus, journalisée.
- Contrat généré (PDF), signature simple avec horodatage et IP.
- Taux 2 % TA, mensualités constantes, exemple de référence exact.

## 6. Simulateur et amortissement — ✅

- Calcul instantané côté serveur (API) et affichage sans latence.
- Tableau d'amortissement ligne par ligne : échéance, capital, intérêts,
  mensualité, capital restant dû, dernier solde exactement nul.
- Export PDF et impression. Historique des simulations pour un client connecté.
- Tests unitaires : 15 (dont la référence 50 000 € / 24 mois à 2 % → 2 127,01 €).

## 7. Dashboard client — ✅

Vue générale (solde, capital restant dû, prochaine mensualité, KYC), prêts,
simulateur, échéancier, remboursements, cartes, comptes et moyens de paiement,
transactions, documents, messagerie, notifications, profil, sécurité, paramètres
(dont thème clair / sombre).

## 8. Décaissement — ✅ / 🟡

Les 9 étapes demandées sont implémentées : approbation, consultation des
conditions, signature, choix du moyen de réception, vérification, validation par
un agent financier, exécution par le prestataire, confirmation, mise à jour du
dashboard (notification + opération). Le transfert réel passe par l'adaptateur
de paiement (`src/lib/providers.ts`) : 🟡 en test, à raccorder.

## 9. Cartes virtuelles Free et Premium — 🟡

- Free (0 €) et Premium (50 €), facture et frais générés pour Premium.
- Création, nom du porteur, activation, gel, blocage, suppression, limites.
- Transactions de carte et notifications.
- Seuls un jeton et les 4 derniers chiffres sont conservés ; aucun PAN complet.
- Émission réelle : adaptateur émetteur (🟡 à raccorder).

## 10. Comptes bancaires et moyens de paiement — 🟡

- Ajout d'un moyen (IBAN / carte, tokenisé), vérification par micro-dépôt
  simulé, choix du moyen principal, suppression.
- Pas de véritable validation IBAN bancaire (⬜ allotissement / vérification
  BIC et titulaire via prestataire à raccorder).

## 11. Remboursements automatiques — ✅ / 🟡

- Prélèvement sur le moyen principal, échéance par échéance, effet idempotent.
- Paiement réussi, échoué (motif, nouvelle tentative possible), partiel supporté.
- Retard : statut `OVERDUE`, intérêts de retard et frais selon paramètres,
  notifications, relances, régularisation.
- Ordonnancement automatique : fonction `refreshOverdueLoans()` disponible ;
  appelée depuis l'administration, à brancher sur un cron en production (🟡).

## 12. Messagerie et support — ✅

- Conversations liées à un dossier ou générales, messages client/administration,
  indicateur de non-lus, notifications.
- Temps réel : rafraîchissement à la navigation et rafraîchissement manuel ;
  pas de WebSocket (⬜ si le temps réel strict est exigé).

## 13. Frais et facturation — ✅

Frais paramétrables (dossier, retard, carte Premium, transfert), facturation
automatique et manuelle, statuts, PDF, notifications, vue client et admin.

## 14. BANCO UNITED AI — ✅

- Compréhension de la demande, extraction des paramètres (montant, durée, objet,
  situation, capacité), appel du moteur financier, résultats exacts, informations
  manquantes.
- Génération de documents : proposition, échéancier, détail des frais,
  récapitulatif, liste des justificatifs, projet de contrat.
- Statuts : brouillon → validé → envoyé → archivé. Aucun document n'est envoyé
  sans validation humaine ; l'IA n'approuve pas, ne refuse pas, ne fixe pas les
  frais.
- Analyse déterministe interne : 🟡 un fournisseur LLM peut être branché
  (`src/lib/ai.ts`) sans changer les garde-fous.

## 15. Dashboard administrateur — ✅

- Statistiques : clients inscrits et vérifiés, demandes, en attente, approuvées,
  refusées, montants décaissés, remboursements encaissés, retards, cartes,
  transactions, frais facturés.
- Gestion : clients, KYC, prêts, contrats, décaissements, remboursements,
  cartes, paiements, frais, factures, documents, messagerie, IA, notifications,
  paramètres, équipe, journal d'audit.
- 6 rôles et permissions granulaires (26 permissions vérifiées côté serveur).

## 16. Notifications et emails — ✅ / 🟡

- 16 événements demandés couverts (inscription, vérification, demande, statut,
  approbation, refus, signature, décaissement, échéance prochaine, paiement
  réussi, échoué, retard, message, carte créée, transaction, document).
- Notifications in-app et file d'emails multilingue (`EmailOutbox`).
- Envoi SMTP réel : 🟡 à raccorder ; en test, les emails sont journalisés et
  consultables (pas d'envoi sortant).

## 17. Base de données — ✅

PostgreSQL + Prisma, 25 entités demandées présentes (plus quelques tables de
liaison), relations, index, contraintes d'unicité, clés étrangères, migration
`db push` / `migrate`. Cloisonnement par `userId` vérifié par tests d'accès
croisé (403/404).

## 18. Technologies — ✅

Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS, Lucide,
API Node.js, PostgreSQL, Prisma ORM, stockage documentaire disque (.storage),
service email en file.

## 19. Sécurité et conformité — ✅ / ⬜

Livré : RGPD (consentements, export des données personnelles en JSON depuis
l'espace client, anonymisation du compte sur demande, mentions et politique), KYC (niveaux, documents,
vérification humaine), LCB-FT (contrôles, journalisation), contrôles antifraude
simples, 2FA, sessions, en-têtes de sécurité, chiffrement des secrets,
journal d'audit, sauvegardes documentées (`pg_dump`), gestion des erreurs.
Distinction opérateur / prêteur légal / prestataire de paiement / émetteur :
présente dans les mentions légales.
À faire (⬜, hors périmètre technique) : analyse juridique pays par pays,
enregistrement réglementaire, procédure d'incident formelle, rétention
réglementaire automatisée.

## 20. Qualité, tests et fiabilité — ✅

- `npm test` : 15 tests moteur (référence, arrondis, dernier solde, taux,
  échéance, intérêts, durée, refus d'entrées invalides).
- `scripts/e2e.ts` : parcours complet de bout en bout (inscription, KYC, prêt,
  approbation, signature, décaissement, remboursements, refus, IA, PDF).
- `tsc --noEmit` et `next build` propres.
- Idempotence des paiements par référence d'opération unique ; contraintes
  d'unicité en base ; validation systématique des entrées côté serveur.
- Tests de charge et de restauration : ⬜ non exécutés (procédures décrites).

## 21. Expérience utilisateur — ✅

- Skeletons de chargement, messages de confirmation et d'erreur explicites,
  pages vides explicatives, page 404, page d'erreur, navigation cohérente.
- Responsive du mobile au grand écran, thème clair et sombre, focus visible,
  libellés de formulaires, contrastes de la charte.

## 22. Livraison et développement — ✅

Les 5 phases sont couvertes. Aucune fonctionnalité n'est une simple
démonstration : chaque bouton appelle une action serveur ou une API réelle, et
les données affichées proviennent de la base. Les seules limites sont les
prestataires externes (paiement, carte, KYC, email, LLM) et les points
réglementaires listés ci-dessus.
