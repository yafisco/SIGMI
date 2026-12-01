const { jsPDF } = require('jspdf');
const fs = require('fs');
const path = require('path');

const doc = new jsPDF();

// En-tête professionnel avec dégradé bleu
doc.setFillColor(29, 78, 216);
doc.rect(0, 0, 210, 45, 'F');

// Titre SIGMI en blanc
doc.setTextColor(255, 255, 255);
doc.setFontSize(28);
doc.setFont('helvetica', 'bold');
doc.text('SIGMI', 105, 18, { align: 'center' });

doc.setFontSize(14);
doc.setFont('helvetica', 'normal');
doc.text('Système d\'Information GROUP MI', 105, 28, { align: 'center' });

// Version et auteur
doc.setFontSize(10);
doc.text('Version 4.0', 105, 34, { align: 'center' });
doc.text('Par Ibrahima Tonton Yafa', 105, 40, { align: 'center' });

// Ligne dorée de séparation
doc.setDrawColor(212, 175, 55);
doc.setLineWidth(3);
doc.line(0, 45, 210, 45);

// Informations du document
let y = 60;
const leftMargin = 20;
const rightMargin = 190;

doc.setTextColor(29, 78, 216);
doc.setFontSize(16);
doc.setFont('helvetica', 'bold');
doc.text('Cahier des Charges', leftMargin, y);
y += 10;

doc.setTextColor(100, 100, 100);
doc.setFontSize(11);
doc.setFont('helvetica', 'normal');
doc.text('Date : 26 novembre 2026', leftMargin, y);
y += 7;
doc.text('Stagiaire Développeur Front-End', leftMargin, y);
y += 7;
doc.text('Groupe MI', leftMargin, y);
y += 7;
doc.text('Thiès, Sénégal', leftMargin, y);
y += 15;

// Ligne de séparation grise
doc.setDrawColor(200, 200, 200);
doc.setLineWidth(1);
doc.line(leftMargin, y, rightMargin, y);
y += 15;

// Fonction pour ajouter une section
function addSection(title, content) {
  // Nouvelle page si nécessaire
  if (y > 260) {
    doc.addPage();
    y = 20;
  }

  doc.setTextColor(29, 78, 216);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(title, leftMargin, y);
  y += 10;

  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const lines = doc.splitTextToSize(content, rightMargin - leftMargin);
  lines.forEach(line => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, leftMargin, y);
    y += 6;
  });
  y += 10;
}

// Contenu
addSection('Informations sur l\'entreprise', 
`GROUP MI - UNE seule entité légale
- Logo : Unique
- NINEA : Unique
- RCCM : Unique
- Slogan : « Diversifier, innover, impacter »
- Adresse : Dixième Riaom, Derrière la Manufacture, Thiès
- Partenaire : Modera Tech

6 Pôles d'activité :
ING - Ingénierie Informatique (Prestations)
BTP - Génie Civil & BTP (Travaux, études, acomptes)
ENR - Transition Énergétique (Matériel + installation)
TRD - Trading International (Marchandises - stock)
AGR - Agro Business (Produits - stock)
CIIE - Centre d'Incubation (Prestations)`
);

addSection('Historique des versions',
`v1.0 - Octobre 2026 : Version initiale - Structure de base
v2.0 - Novembre 2026 : Ajout des modules Commercial, Finance, Recrutement
v3.0 - Novembre 2026 : Amélioration RLS, notifications, demandes d'agrément
v4.0 - 26 novembre 2026 : Réunion DG - Refonte Facturation, Stocks, Logo, Fonction utilisateur`
);

addSection('Changements v4.0',
`1. Facturation centralisée : UN SEUL module Facturation pour les 6 pôles
2. Gestion par pôle : Chaque utilisateur ne voit que ses pôles (DG et comptable : sélecteur)
3. Numérotation : Suite continue (FA-AAAA-00001) ; série par pôle optionnelle
4. BL = Bordereau de Livraison : Terme officiel chez GROUP MI
5. Infos légales : Saisies une seule fois (table entreprise) et reprises sur tous les documents
6. Lignes de devis/facture : PRODUIT (avec stock) ou PRESTATION (sans stock)
7. Devise : FCFA partout, sans centimes
8. Logo client : Upload dans formulaire, affichage dans liste/fiche/documents
9. Fonction utilisateur : Nouveau champ, affiché dans workspace et liste utilisateurs
10. Formatage des noms : Majuscule au début de chaque mot`
);

addSection('Points à clarifier',
`1. Avoirs sur facture : Comment gérer les avoirs sur facture ?
2. Dongles : De quoi s'agit-il exactement ?
3. Immobilier : Locations, terrains - Rattaché au pôle BTP ?
4. Stocks : Quels nombres en plus de la quantité ?
5. Numérotation : Unique ou par pôle (avec validation comptable) ?
6. Tableau de bord DG : Contenu détaillé - Quels KPIs exacts ?
7. Menus à valider : Quels sont les « deux menus » à valider avant le point avec Modera Tech ?
8. Modèles de documents : Comment résoudre le partage des modèles entre utilisateurs ?`
);

addSection('Plan de mise en œuvre par lots',
`Lot 1 (Semaine 1) : Corrections immédiates
- Formatage des noms, champ Fonction, affichage fonction, Logo client, bugs suppression

Lot 2 (Semaines 2-3) : Module Facturation v4
- Renommer Vente en Facturation, table entreprise, sélecteur pôle, lignes PRODUIT/PRESTATION, blocage stock, statuts, marquer payé, numérotation

Lot 3 (Semaine 4) : Devis et BL
- + Ajouter produit, remise, TVA 18%, conditions, notes, signature, devis→BL→facture

Lot 4 (Semaine 5) : Stocks et Fournisseurs
- Mouvements, produits (FCFA, image), fournisseurs (conditions paiement)

Lot 5 (Semaine 6) : Demandes d'agrément v4
- .docx modifiable, envoi direct, validation modèle, bouton statut, graphiques

Lot 6 (Semaine 7) : Prospects et Clients v4
- Convertir prospect, modifier contact, civilité, logo GROUP MI, référence, envoi mails

Lot 7 (Semaine 8) : Tableau de bord DG
- CA par pôle, impayés, total groupe, devis en cours, agréments

Lot 8 (Semaine 9) : RLS et Profils
- Table acces_poles, comptable, profils par pôle, politique profils`
);

addSection('Tableau récapitulatif par module',
`Prospects/Clients : Logo, civilité, référence, conversion (🔧 P1)
Demandes agrément : .docx, envoi direct, CC, graphiques (🔧 P1)
Suivi demandes : Tableau de bord DG (🆕 P2)
Produits : Prix FCFA, image (🔧 P1)
Fournisseurs : Conditions paiement (🔧 P2)
Stocks : Mouvements, nombres (🔧 P1)
Devis : BL, flux devis→BL→facture (🔧 P1)
Facturation : Refonte complète, pôles, profils (🔧 P1)
Documents : Partage modèles (🔧 P3)
Utilisateurs : Fonction, formatage noms (🔧 P1)

Légende : 🔧 À modifier, 🆕 Nouveau`
);

addSection('Architecture technique',
`Frontend : Next.js 16.3.6, React, TypeScript, Tailwind CSS
Backend : Supabase (PostgreSQL, Auth, Storage, Realtime)
Auth : Supabase Auth
RLS : Politiques par pôle (table acces_poles)
Storage : Supabase Storage (client-logos, documents)

Nouveaux buckets Storage :
- client-logos : Logos des entreprises (public)
- documents : Modèles et documents partagés`
);

addSection('Contraintes',
`- Devise : FCFA uniquement, sans centimes
- Numérotation : FA-AAAA-00001 (continue) ou par pôle (validation comptable)
- BL = Bordereau de Livraison (terminologie officielle)
- Infos légales : Table entreprise unique
- RLS : Chaque utilisateur ne voit que ses pôles (sauf DG et comptable)
- Comptable : Peut voir toutes factures, ne peut pas facturer`
);

addSection('Matrice des droits (Rôle × Module × Action)',
`Direction Générale : CRUDE sur tous les modules + Lecture globale
Commercial : CRUDE (son pôle) + Lecture (son pôle)
Responsable Pôle : CRUDE (son pôle) + Lecture (son pôle)
Finance Comptabilité : Lecture + Validation payé + Lecture globale
Back Office : Lecture uniquement
Admin : CRUDE sur tous les modules`
);

// Pied de page sur chaque page
const pageCount = doc.internal.getNumberOfPages();
for (let i = 1; i <= pageCount; i++) {
  doc.setPage(i);
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Page ' + i + ' sur ' + pageCount, 105, 290, { align: 'center' });
  doc.text('Document généré le 26 novembre 2026', 105, 295, { align: 'center' });
  doc.text('Ibrahima Tonton Yafa - Stagiaire Développeur Front-End - Groupe MI', 105, 298, { align: 'center' });
}

// Sauvegarder
const outputPath = path.join(__dirname, '..', 'cahier-des-charges-sigmi-v4.pdf');
doc.save(outputPath);

console.log('✅ PDF généré avec succès :', outputPath);
