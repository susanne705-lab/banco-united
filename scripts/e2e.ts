/**
 * Test de bout en bout du parcours de financement (sans navigateur).
 *   npx tsx --conditions=react-server scripts/e2e.ts
 * Exécute : inscription → KYC → demande → approbation → signature → décaissement
 * → remboursement → IA → documents. Échoue si une étape ne se comporte pas comme attendu.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildAmortization } from "../src/lib/finance";
import {
  approveLoan,
  authorizeDisbursement,
  createLoanApplication,
  executeDisbursement,
  payInstalment,
  refreshOverdueLoans,
  requestDisbursement,
  reviewKyc,
  signContract,
  uploadSignedContract,
  payLoanFee,
  addLoanFee,
  depositToAccount,
  startReview,
  submitKycDocument,
  submitLoanApplication,
  rejectLoan
} from "../src/lib/loans";
import { analyzePrompt, saveAnalysis, generateAiDocument } from "../src/lib/ai";
import { confirmInsuranceForm, submitInsuranceForm } from "../src/lib/insurance";
import { readDocumentFile } from "../src/lib/storage";

const prisma = new PrismaClient();

function assert(cond: unknown, message: string) {
  if (!cond) {
    console.error("ÉCHEC :", message);
    process.exitCode = 1;
    throw new Error(message);
  }
  console.log("  ✓", message);
}

async function main() {
  const stamp = Date.now();
  const admin = await prisma.adminUser.findFirst({ where: { role: { key: "SUPER_ADMIN" } } });
  const creditOfficer = await prisma.adminUser.findFirst({ where: { role: { key: "CREDIT_OFFICER" } } });
  const financeOfficer = await prisma.adminUser.findFirst({ where: { role: { key: "FINANCE_OFFICER" } } });
  assert(admin && creditOfficer && financeOfficer, "comptes administrateurs présents (seed)");

  // ---------------------------------------------------------- 1. client
  const user = await prisma.user.create({
    data: {
      email: `e2e-${stamp}@banco-united.test`,
      passwordHash: await bcrypt.hash("Test1234!", 10),
      firstName: "Test",
      lastName: "E2E",
      phone: "+33600000000",
      country: "FR",
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      locale: "fr"
    }
  });
  assert(user.id, "client créé");

  // ---------------------------------------------------------- 2. KYC
  await submitKycDocument(user, "IDENTITY", "cni.pdf");
  const kyc = await prisma.kycVerification.findFirst({ where: { userId: user.id, type: "IDENTITY" } });
  assert(kyc && kyc.status === "PENDING", "justificatif KYC déposé en attente");
  await reviewKyc(admin!.id, kyc!.id, "APPROVED");
  const userAfterKyc = await prisma.user.findUnique({ where: { id: user.id } });
  assert(userAfterKyc!.kycLevel >= 2, "KYC validé → niveau 2");
  Object.assign(user, userAfterKyc!);

  // ---------------------------------------------------------- 3. demande de prêt
  const loan = await createLoanApplication(user, { amountCents: 5_000_000, months: 24, purpose: "Projet" });
  assert(loan.status === "DRAFT", "demande créée en brouillon");
  assert(loan.monthlyPaymentCents === 212701, "mensualité enregistrée = 2 127,01 €");

  await submitLoanApplication(user, loan.id);
  assert((await prisma.loanApplication.findUnique({ where: { id: loan.id } }))!.status === "SUBMITTED", "demande soumise");

  // IA : tableau d'amortissement + formulaire d'assurance créés dès la soumission
  const afterSubmit = await prisma.loanApplication.findUnique({
    where: { id: loan.id },
    include: { schedule: true, insurance: true, documents: true }
  });
  assert(afterSubmit!.schedule && (afterSubmit!.schedule.rows as unknown[]).length === 24, "IA : tableau d'amortissement généré à la soumission");
  assert(afterSubmit!.documents.some((d) => d.type === "AMORTIZATION_SCHEDULE" && d.uploadedBy === "AI"), "IA : PDF d'échéancier rattaché au dossier");
  assert(afterSubmit!.insurance?.status === "PENDING", "IA : formulaire d'assurance émis (en attente de confirmation)");

  // Sans confirmation du pop-up, le formulaire ne peut pas être rempli
  let refusedBeforeConfirm = false;
  try {
    await submitInsuranceForm(user, loan.id, { birthDate: "1990-05-12", birthPlace: "Lyon", beneficiaryName: "X", beneficiaryRelation: "Sœur", smoker: "no", riskySport: "no", consent: "yes" });
  } catch (e) {
    refusedBeforeConfirm = e instanceof Error && e.message === "errors.insuranceNotConfirmed";
  }
  assert(refusedBeforeConfirm, "formulaire refusé tant que le pop-up n'est pas confirmé");

  // Le client confirme dans le pop-up → le formulaire est envoyé
  const confirmedForm = await confirmInsuranceForm(user, loan.id);
  assert(confirmedForm.status === "CONFIRMED" && !!confirmedForm.confirmedAt, "pop-up confirmé → formulaire transmis au client");

  // Le client répond au formulaire → l'IA produit l'attestation d'assurance
  const insuranceDoc = await submitInsuranceForm(user, loan.id, {
    birthDate: "1990-05-12",
    birthPlace: "Lyon",
    nationality: "FR",
    phone: "+33600000000",
    email: user.email,
    address: "12 rue de la République",
    city: "Lyon",
    postalCode: "69002",
    country: "FR",
    occupation: "Développeuse",
    employer: "ACME",
    annualIncome: "55000",
    maritalStatus: "single",
    beneficiaryName: "Marie E2E",
    beneficiaryRelation: "Sœur",
    smoker: "no",
    riskySport: "no",
    healthConditions: "",
    existingInsurance: "",
    consent: "yes"
  });
  assert(insuranceDoc.type === "LOAN_INSURANCE" && insuranceDoc.uploadedBy === "AI", "IA : attestation d'assurance générée (Document type LOAN_INSURANCE)");
  const insuranceForm = await prisma.loanInsuranceForm.findUnique({ where: { loanId: loan.id } });
  assert(insuranceForm!.status === "SUBMITTED" && insuranceForm!.documentId === insuranceDoc.id, "formulaire d'assurance enregistré et lié à l'attestation");
  const insurancePdfBuffer = await readDocumentFile(insuranceDoc.storagePath);
  assert(insurancePdfBuffer && insurancePdfBuffer.subarray(0, 4).toString() === "%PDF", "attestation d'assurance PDF lisible");

  await startReview(creditOfficer!.id, loan.id);
  await approveLoan(creditOfficer!.id, loan.id, "Dossier conforme");
  const approved = await prisma.loanApplication.findUnique({ where: { id: loan.id }, include: { contract: true, documents: true } });
  assert(approved!.status === "APPROVED", "demande approuvée par un agent de crédit");
  assert(!!approved!.contract, "contrat créé en attente de signature");
  assert(approved!.documents.length >= 2, "documents générés (proposition + échéancier)");

  // ---------------------------------------------------------- 4. signature
  await signContract(user, loan.id, "Test E2E");
  const signed = await prisma.loanApplication.findUnique({ where: { id: loan.id }, include: { schedule: true, contract: true, fees: true } });
  assert(signed!.status === "SIGNED_CONTRACT_PENDING", "contrat signé → contrat signé à renvoyer");
  assert(signed!.contract!.status === "SIGNED", "contrat marqué SIGNED");
  assert(signed!.schedule && (signed!.schedule.rows as unknown[]).length === 24, "échéancier de 24 lignes généré");
  const feeRow = signed!.fees.find((f) => f.definitionKey === "APPLICATION_FEE");
  assert(feeRow && feeRow.status === "DUE" && feeRow.amountCents === 26_500, "frais de dossier fixes générés (265 € à régler, non déduits du prêt)");

  const method = await prisma.paymentMethod.create({
    data: {
      userId: user.id,
      type: "BANK_ACCOUNT",
      label: "Compte test",
      provider: "test",
      providerToken: "tok_e2e_" + stamp,
      last4: "9999",
      holderName: "Test E2E",
      country: "FR",
      status: "VERIFIED",
      verifiedAt: new Date(),
      isPrimary: true
    }
  });

  // ------------------------------------------- 4bis. contrat signé renvoyé + frais de dossier
  const signedBuffer = Buffer.from("%PDF-1.4\n% contrat signé e2e\n");
  const afterUpload = await uploadSignedContract(user, loan.id, {
    name: "contrat-signe.pdf",
    mimeType: "application/pdf",
    sizeBytes: signedBuffer.length,
    buffer: signedBuffer
  });
  assert(afterUpload.status === "FEE_PENDING", "contrat signé renvoyé → frais de dossier à régler");
  const returnedDoc = await prisma.document.findFirst({ where: { loanId: loan.id, type: "SIGNED_CONTRACT" } });
  assert(!!returnedDoc && returnedDoc.uploadedBy === "USER", "contrat signé enregistré (Document SIGNED_CONTRACT)");
  const loanChat = await prisma.conversation.findFirst({ where: { loanId: loan.id }, include: { messages: true } });
  assert(!!loanChat && loanChat.messages.length >= 2, "conversation de suivi du dossier ouverte avec le journal des étapes");
  assert(loanChat!.messages.some((m) => m.senderType === "SYSTEM"), "messages système d'étape dans la conversation");

  const blocked = await requestDisbursement(user, loan.id, method.id)
    .then(() => false)
    .catch(() => true);
  assert(blocked, "décaissement refusé avant paiement des frais de dossier");

  // Les frais ne sont pas déduits du prêt : il faut un dépôt sur le compte.
  const noBalance = await payLoanFee(user, loan.id)
    .then(() => false)
    .catch((e) => e instanceof Error && e.message === "errors.insufficientBalance");
  assert(noBalance, "paiement des frais refusé sans dépôt préalable (solde insuffisant)");

  const deposit = await depositToAccount(user, 30_000, method.id);
  assert(deposit.ok && deposit.balanceCents === 30_000, "dépôt de 300 € crédité sur le compte");

  await addLoanFee(financeOfficer!.id, loan.id, { label: "Frais de document — certificat", amountCents: 1_500, explanation: "Pièce demandée dans la discussion" });
  const afterExtraFee = await prisma.loanApplication.findUnique({ where: { id: loan.id } });
  assert(afterExtraFee!.status === "FEE_PENDING", "frais de document ajoutés par l'admin → dossier bloqué en attente de frais");

  const feePayment = await payLoanFee(user, loan.id);
  assert(feePayment.ok && feePayment.loan.status === "FEE_PENDING", "frais de dossier payés depuis le solde, autre frais encore dû");
  const feePayment2 = await payLoanFee(user, loan.id);
  assert(feePayment2.ok && feePayment2.loan.status === "READY_FOR_DISBURSEMENT", "tous les frais réglés → prêt à décaisser");
  const feePaid = await prisma.fee.findFirst({ where: { loanId: loan.id, definitionKey: "APPLICATION_FEE" } });
  assert(feePaid!.status === "PAID" && !!feePaid!.paidAt, "frais marqués PAID");
  const depositAccount = await prisma.account.findFirst({ where: { userId: user.id, kind: "RECEIVING" } });
  assert(depositAccount!.balanceCents === 2_000, "solde du compte après paiement des frais (300 − 265 − 15 €)");
  const afterFeesLoan = await prisma.loanApplication.findUnique({ where: { id: loan.id } });
  assert(afterFeesLoan!.amountCents === 5_000_000, "montant du prêt intact : les frais n'en sont pas déduits");
  const chatAfterFee = await prisma.conversation.findFirst({ where: { loanId: loan.id }, include: { messages: true } });
  assert(chatAfterFee!.messages.length > loanChat!.messages.length, "conversation mise à jour après paiement des frais");

  // ---------------------------------------------------------- 5. décaissement
  const ds = await requestDisbursement(user, loan.id, method.id);
  assert(ds.status === "PENDING", "décaissement demandé (en attente)");
  await authorizeDisbursement(financeOfficer!.id, ds.id);
  const executed = await executeDisbursement(financeOfficer!.id, ds.id);
  assert(executed.ok, "décaissement exécuté par l'agent financier");

  const afterDisbursement = await prisma.loanApplication.findUnique({ where: { id: loan.id }, include: { schedule: { include: { payments: true } } } });
  assert(afterDisbursement!.status === "IN_REPAYMENT", "prêt passé en remboursement");
  assert(afterDisbursement!.schedule!.payments.length === 24, "24 échéances créées");

  const account = await prisma.account.findFirst({ where: { userId: user.id } });
  assert(account && account.balanceCents === 5_002_000, "compte crédité du montant total du prêt (50 000 €) + solde restant");

  // ---------------------------------------------------------- 6. remboursement
  const firstPayment = afterDisbursement!.schedule!.payments.find((p) => p.number === 1)!;
  const paid = await payInstalment(user, firstPayment.id);
  assert(paid.ok, "première échéance payée");
  const paidRow = await prisma.loanPayment.findUnique({ where: { id: firstPayment.id } });
  assert(paidRow!.status === "SUCCEEDED", "échéance marquée SUCCEEDED");

  // Paiement en échec (jeton "tok_fail…")
  const failingMethod = await prisma.paymentMethod.create({
    data: {
      userId: user.id,
      type: "CARD",
      label: "Carte en échec",
      provider: "test",
      providerToken: "tok_fail_" + stamp,
      last4: "0001",
      status: "VERIFIED",
      isPrimary: false
    }
  });
  const secondPayment = afterDisbursement!.schedule!.payments.find((p) => p.number === 2)!;
  await prisma.paymentMethod.update({ where: { id: method.id }, data: { isPrimary: false } });
  await prisma.paymentMethod.update({ where: { id: failingMethod.id }, data: { isPrimary: true } });
  const failed = await payInstalment(user, secondPayment.id);
  assert(!failed.ok, "paiement refusé quand le prestataire refuse");
  const failedRow = await prisma.loanPayment.findUnique({ where: { id: secondPayment.id } });
  assert(failedRow!.status === "FAILED", "échéance marquée FAILED");

  // Retard
  await prisma.loanPayment.update({ where: { id: secondPayment.id }, data: { dueDate: new Date(Date.now() - 86400000) } });
  const overdueCount = await refreshOverdueLoans();
  assert(overdueCount >= 1, "prêt passé en retard détecté");
  const overdueLoan = await prisma.loanApplication.findUnique({ where: { id: loan.id } });
  assert(overdueLoan!.status === "OVERDUE", "statut du prêt = OVERDUE");

  // ---------------------------------------------------------- 7. refus d'un autre dossier
  const loan2 = await createLoanApplication(user, { amountCents: 1_200_000, months: 12 });
  await submitLoanApplication(user, loan2.id);
  await rejectLoan(creditOfficer!.id, loan2.id, "Revenus insuffisants");
  assert((await prisma.loanApplication.findUnique({ where: { id: loan2.id } }))!.status === "REJECTED", "demande refusée avec motif");

  // ---------------------------------------------------------- 8. IA
  const analysis = await analyzePrompt("Prépare une proposition indicative pour un client qui souhaite emprunter 50 000 € sur 24 mois avec un taux annuel de 2 %.");
  assert(analysis.quote?.monthlyPaymentCents === 212701, "IA → mensualité exacte du moteur financier");
  assert(analysis.quote?.totalInterestCents === 104832, "IA → intérêts exacts du moteur financier");
  assert(analysis.missingInfo.length === 0, "IA → aucun paramètre manquant");
  const record = await saveAnalysis(admin!.id, "prompt test", analysis);
  const aiDoc = await generateAiDocument({ analysisId: record.id, adminId: admin!.id, type: "LOAN_PROPOSAL", language: "fr" });
  const payload = aiDoc.payload as { storagePath: string };
  const pdf = await readDocumentFile(payload.storagePath);
  assert(pdf && pdf.subarray(0, 5).toString() === "%PDF-", "document IA généré en PDF valide");
  assert(aiDoc.status === "DRAFT", "document IA créé au statut DRAFT (validation humaine requise)");

  // ---------------------------------------------------------- 9. calcul de référence
  const ref = buildAmortization({ principalCents: 5_000_000, months: 24, annualRateBps: 200, startDate: "2026-01-15" });
  assert(ref.monthlyPaymentCents === 212701 && ref.totalInterestCents === 104832, "exemple de référence conforme");
  assert(ref.schedule[ref.schedule.length - 1].balanceCents === 0, "dernière échéance solde le capital");

  console.log("\nTous les contrôles E2E sont passés.");
  console.log("Client de test :", user.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
