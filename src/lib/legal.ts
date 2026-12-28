import type { Locale } from "@/lib/i18n.shared";

export type LegalDoc = { title: string; intro: string; sections: { heading: string; text: string }[] };

const CONTENT: Record<string, Record<Locale, LegalDoc>> = {
  legal: {
    fr: {
      title: "Mentions légales",
      intro: "BANCO UNITED est l'opérateur technique de la présente plateforme. Les rôles de prêteur, de prestataire de paiement et d'émetteur de cartes sont assurés par des partenaires distincts, identifiés dans vos documents contractuels.",
      sections: [
        { heading: "Éditeur", text: "BANCO UNITED — plateforme européenne de financement et de services financiers numériques." },
        { heading: "Environnement de test", text: "Cet environnement est un environnement de démonstration : aucun mouvement financier réel n'est exécuté, aucune carte n'est utilisable et aucun prêt n'est réellement décaissé." },
        { heading: "Hébergement", text: "Les données sont hébergées dans l'Union européenne." }
      ]
    },
    en: {
      title: "Legal notice",
      intro: "BANCO UNITED is the technical operator of this platform. The roles of lender, payment provider and card issuer are held by separate partners identified in your contractual documents.",
      sections: [
        { heading: "Publisher", text: "BANCO UNITED — European platform for digital financing and financial services." },
        { heading: "Test environment", text: "This environment is a demonstration environment: no real financial movement is executed, no card is usable and no loan is actually disbursed." },
        { heading: "Hosting", text: "Data is hosted in the European Union." }
      ]
    },
    es: {
      title: "Aviso legal",
      intro: "BANCO UNITED es el operador técnico de esta plataforma. Las funciones de prestamista, proveedor de pago y emisor de tarjetas corresponden a socios distintos, identificados en sus documentos contractuales.",
      sections: [
        { heading: "Editor", text: "BANCO UNITED — plataforma europea de financiación y servicios financieros digitales." },
        { heading: "Entorno de prueba", text: "Este entorno es una demostración: no se ejecuta ninguna transacción financiera real, ninguna tarjeta es utilizable y ningún préstamo se desembolsa realmente." },
        { heading: "Alojamiento", text: "Los datos se alojan en la Unión Europea." }
      ]
    },
    de: {
      title: "Impressum",
      intro: "BANCO UNITED ist der technische Betreiber dieser Plattform. Die Rollen von Darlehensgeber, Zahlungsdienstleister und Kartenherausgeber übernehmen eigenständige Partner, die in Ihren Vertragsunterlagen genannt werden.",
      sections: [
        { heading: "Anbieter", text: "BANCO UNITED — europäische Plattform für digitale Finanzierung und Finanzdienstleistungen." },
        { heading: "Testumgebung", text: "Diese Umgebung ist eine Demonstration: Es werden keine echten Finanztransaktionen ausgeführt, keine Karte ist nutzbar und kein Darlehen wird tatsächlich ausgezahlt." },
        { heading: "Hosting", text: "Die Daten werden in der Europäischen Union gehostet." }
      ]
    }
  },
  privacy: {
    fr: {
      title: "Politique de confidentialité (RGPD)",
      intro: "Nous traitons vos données personnelles conformément au Règlement général sur la protection des données.",
      sections: [
        { heading: "Données collectées", text: "Identité, coordonnées, informations de dossier de financement, justificatifs KYC et journaux techniques nécessaires au fonctionnement du service." },
        { heading: "Finalités", text: "Gestion de votre compte et de vos demandes, obligations légales (KYC/LCB-FT), sécurité et prévention de la fraude." },
        { heading: "Conservation", text: "Les données sont conservées pendant la durée de la relation contractuelle et les durées légales de conservation applicables." },
        { heading: "Vos droits", text: "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation et d'opposition. Vous pouvez exercer ces droits depuis votre espace client ou en contactant le support." },
        { heading: "Sécurité", text: "Chiffrement des secrets, contrôle d'accès par rôles, journalisation des accès, tokenisation des moyens de paiement, sauvegardes régulières." }
      ]
    },
    en: {
      title: "Privacy policy (GDPR)",
      intro: "We process your personal data in accordance with the General Data Protection Regulation.",
      sections: [
        { heading: "Data collected", text: "Identity, contact details, financing application information, KYC documents and technical logs required to operate the service." },
        { heading: "Purposes", text: "Managing your account and applications, legal obligations (KYC/AML), security and fraud prevention." },
        { heading: "Retention", text: "Data is kept for the duration of the contractual relationship and applicable legal retention periods." },
        { heading: "Your rights", text: "You have the right to access, rectify, erase, restrict and object. You can exercise these rights from your client area or by contacting support." },
        { heading: "Security", text: "Encryption of secrets, role-based access control, access logging, payment method tokenization, regular backups." }
      ]
    },
    es: {
      title: "Política de privacidad (RGPD)",
      intro: "Tratamos sus datos personales conforme al Reglamento General de Protección de Datos.",
      sections: [
        { heading: "Datos recogidos", text: "Identidad, datos de contacto, información de la solicitud de financiación, justificantes KYC y registros técnicos necesarios para el servicio." },
        { heading: "Finalidades", text: "Gestión de su cuenta y solicitudes, obligaciones legales (KYC/LCB-FT), seguridad y prevención del fraude." },
        { heading: "Conservación", text: "Los datos se conservan durante la relación contractual y los plazos legales aplicables." },
        { heading: "Sus derechos", text: "Derechos de acceso, rectificación, supresión, limitación y oposición, ejercitables desde su área de cliente o contactando con soporte." },
        { heading: "Seguridad", text: "Cifrado de secretos, control de acceso por roles, registro de accesos, tokenización de medios de pago y copias de seguridad periódicas." }
      ]
    },
    de: {
      title: "Datenschutzerklärung (DSGVO)",
      intro: "Wir verarbeiten Ihre personenbezogenen Daten gemäß der Datenschutz-Grundverordnung.",
      sections: [
        { heading: "Erhobene Daten", text: "Identität, Kontaktdaten, Angaben zum Finanzierungsantrag, KYC-Nachweise und technische Protokolle, die für den Betrieb erforderlich sind." },
        { heading: "Zwecke", text: "Verwaltung Ihres Kontos und Ihrer Anträge, gesetzliche Pflichten (KYC/Geldwäscheprävention), Sicherheit und Betrugsprävention." },
        { heading: "Speicherdauer", text: "Daten werden für die Dauer des Vertragsverhältnisses und die geltenden gesetzlichen Aufbewahrungsfristen gespeichert." },
        { heading: "Ihre Rechte", text: "Auskunft, Berichtigung, Löschung, Einschränkung und Widerspruch – ausübbar in Ihrem Kundenbereich oder über den Support." },
        { heading: "Sicherheit", text: "Verschlüsselung von Geheimnissen, rollenbasierte Zugriffskontrolle, Zugriffsprotokollierung, Tokenisierung von Zahlungsmitteln, regelmäßige Backups." }
      ]
    }
  },
  terms: {
    fr: {
      title: "Conditions générales",
      intro: "Les présentes conditions encadrent l'utilisation de la plateforme BANCO UNITED.",
      sections: [
        { heading: "1. Objet", text: "La plateforme permet de simuler un financement, de déposer une demande, de suivre un dossier et de gérer les moyens de paiement associés." },
        { heading: "2. Transparence tarifaire", text: "Tous les frais applicables sont affichés avant l'engagement. Aucun frais caché ni paiement surprise n'est demandé pour libérer un prêt approuvé." },
        { heading: "3. Décision de financement", text: "L'approbation d'un crédit est une décision contrôlée par des personnes autorisées. Aucune décision n'est prise automatiquement par un système d'intelligence artificielle." },
        { heading: "4. Vérifications", text: "Les opérations financières ne sont possibles qu'après réalisation des vérifications d'identité requises." },
        { heading: "5. Environnement de test", text: "Dans cet environnement, aucune opération financière réelle n'est exécutée." }
      ]
    },
    en: {
      title: "Terms and conditions",
      intro: "These terms govern the use of the BANCO UNITED platform.",
      sections: [
        { heading: "1. Purpose", text: "The platform allows you to simulate financing, submit an application, track a file and manage associated payment methods." },
        { heading: "2. Fee transparency", text: "All applicable fees are shown before commitment. No hidden fee or surprise payment is requested to release an approved loan." },
        { heading: "3. Financing decision", text: "Loan approval is a decision controlled by authorised people. No decision is taken automatically by an artificial intelligence system." },
        { heading: "4. Verification", text: "Financial operations are only possible after the required identity checks are completed." },
        { heading: "5. Test environment", text: "In this environment, no real financial operation is executed." }
      ]
    },
    es: {
      title: "Condiciones generales",
      intro: "Las presentes condiciones regulan el uso de la plataforma BANCO UNITED.",
      sections: [
        { heading: "1. Objeto", text: "La plataforma permite simular una financiación, presentar una solicitud, seguir un expediente y gestionar los medios de pago asociados." },
        { heading: "2. Transparencia tarifaria", text: "Todas las comisiones aplicables se muestran antes del compromiso. No se pide ninguna comisión oculta ni pago sorpresa para liberar un préstamo aprobado." },
        { heading: "3. Decisión de financiación", text: "La aprobación de un crédito es una decisión controlada por personas autorizadas. Ninguna decisión se toma automáticamente por un sistema de inteligencia artificial." },
        { heading: "4. Verificaciones", text: "Las operaciones financieras solo son posibles tras completar las verificaciones de identidad requeridas." },
        { heading: "5. Entorno de prueba", text: "En este entorno no se ejecuta ninguna operación financiera real." }
      ]
    },
    de: {
      title: "Allgemeine Bedingungen",
      intro: "Diese Bedingungen regeln die Nutzung der Plattform BANCO UNITED.",
      sections: [
        { heading: "1. Gegenstand", text: "Die Plattform ermöglicht die Simulation einer Finanzierung, die Antragstellung, die Verfolgung eines Vorgangs und die Verwaltung zugehöriger Zahlungsmittel." },
        { heading: "2. Kostenklarheit", text: "Alle anfallenden Gebühren werden vor der Bindung angezeigt. Für die Freigabe eines genehmigten Darlehens wird keine versteckte Gebühr und keine Überraschungszahlung verlangt." },
        { heading: "3. Finanzierungsentscheidung", text: "Die Kreditgenehmigung ist eine Entscheidung, die von bevollmächtigten Personen kontrolliert wird. Keine Entscheidung wird automatisch von einem KI-System getroffen." },
        { heading: "4. Prüfungen", text: "Finanzvorgänge sind erst nach Abschluss der erforderlichen Identitätsprüfungen möglich." },
        { heading: "5. Testumgebung", text: "In dieser Umgebung wird kein echter Finanzvorgang ausgeführt." }
      ]
    }
  }
};

export function getLegalDoc(kind: "legal" | "privacy" | "terms", locale: Locale): LegalDoc {
  return CONTENT[kind][locale] ?? CONTENT[kind].fr;
}
