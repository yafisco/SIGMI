import jsPDF from 'jspdf';
import { readFileSync } from 'fs';
import { join } from 'path';

const doc = new jsPDF();

// En-tête professionnel
const headerColor = '#1D4ED8';
const textColor = '#1e293b';

// Logo GROUP MI (placeholder - sera remplacé par le vrai logo)
doc.setFillColor(29, 78, 216);
doc.rect(0, 0, 210, 40, 'F');

// Titre en blanc
doc.setTextColor(255, 255, 255);
doc.setFontSize(24);
doc.setFont('helvetica', 'bold');
doc.text('SIGMI', 105, 20, { align: 'center' });

doc.setFontSize(12);
doc.setFont('helvetica', 'normal');
doc.text('Système d\'Information GROUP MI', 105, 30, { align: 'center' });

// Nom de l'auteur
doc.setTextColor(255, 255, 255);
doc.setFontSize(10);
doc.text('Par Ibrahima Tonton Yafa', 105, 36, { align: 'center' });

// Ligne de séparation
doc.setDrawColor(212, 175, 55);
doc.setLineWidth(2);
doc.line(0, 40, 210, 40);

// Informations du document
doc.setTextColor(29, 78, 216);
doc.setFontSize(14);
doc.setFont('helvetica', 'bold');
doc.text('Cahier des Charges v4.0', 20, 55);

doc.setTextColor(100, 100, 100);
doc.setFontSize(10);
doc.setFont('helvetica', 'normal');
doc.text('Date : 26 novembre 2026', 20, 62);
doc.text('Stagiaire Développeur Front-End', 20, 68);
doc.text('Groupe MI', 20, 74);

// Ligne de séparation
doc.setDrawColor(200, 200, 200);
doc.setLineWidth(0.5);
doc.line(20, 80, 190, 80);

// Contenu du cahier des charges
let yPosition = 90;
const leftMargin = 20;
const rightMargin = 190;
const lineHeight = 7;

const addSection = (title: string, content: string) => {
  doc.setTextColor(29, 78, 216);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(title, leftMargin, yPosition);
  yPosition += lineHeight;

  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const lines = doc.splitTextToSize(content, rightMargin - leftMargin);
  lines.forEach((line: string) => {
    if (yPosition > 280) {
      doc.addPage();
      yPosition = 20;
    }
    doc.text(line, leftMargin, yPosition);
    yPosition += lineHeight;
  });
  yPosition += lineHeight;
};

// Informations sur l'entreprise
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

yPosition += 5;

// Historique des versions
addSection('Historique des versions',
`v1.0 - Octobre 2026 : Version initiale - Structure de base
v2.0 - Novembre 2026 : Ajout des modules Commercial, Finance, Recrutement
v3.0 - Novembre 2026 : Amélioration RLS, notifications, demandes d'agrément
v4.0 - 26 novembre 2026 : Réunion DG - Refonte Facturation, Stocks, Logo, Fonction utilisateur`
);

yPosition += 5;

// Changements v4.0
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

yPosition += 5;

// Points à clarifier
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

yPosition += 5;

// Plan de mise en œuvre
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

yPosition += 5;

// Tableau récapitulatif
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

yPosition += 5;

// Architecture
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

yPosition += 5;

// Contraintes
addSection('Contraintes',
`- Devise : FCFA uniquement, sans centimes
- Numérotation : FA-AAAA-00001 (continue) ou par pôle (validation comptable)
- BL = Bordereau de Livraison (terminologie officielle)
- Infos légales : Table entreprise unique
- RLS : Chaque utilisateur ne voit que ses pôles (sauf DG et comptable)
- Comptable : Peut voir toutes factures, ne peut pas facturer`
);

yPosition += 5;

// Pied de page
doc.setFontSize(8);
doc.setTextColor(150, 150, 150);
doc.text('Document généré le 26 novembre 2026', 105, 290, { align: 'center' });
doc.text('Ibrahima Tonton Yafa - Stagiaire Développeur Front-End - Groupe MI', 105, 295, { align: 'center' });

// Sauvegarder le PDF
doc.save('cahier-des-charges-sigmi-v4.pdf');

console.log('PDF généré avec succès : cahier-des-charges-sigmi-v4.pdf');
