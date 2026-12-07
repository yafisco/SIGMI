import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createPDFWithTemplate, addPagination, PDF_TEMPLATES, formatMontantPdf, formatDatePdf, PDF_COLORS } from './pdfLayout';

interface FactureData {
  numero: string;
  client_nom: string;
  client_adresse?: string;
  client_telephone?: string;
  client_ninea?: string;
  date_emission: string;
  date_echeance?: string;
  pole?: string;
  ref_objet?: string;
  lignes: Array<{
    designation: string;
    description?: string;
    quantite: number;
    prix_unitaire: number;
    total_ht: number;
  }>;
  total_ht: number;
  remise?: number;
  tva: number;
  total_ttc: number;
  deja_paye?: number;
  conditions_paiement?: string;
  notes_client?: string;
  entite?: string;
}

/**
 * Convertir un nombre en lettres (version simplifiée pour Sénégal)
 */
function nombreEnLettres(n: number): string {
  // Pour l'instant, retourne une valeur par défaut
  // TODO: implémenter une conversion complète si nécessaire
  return `[À COMPLÉTER : ${n} FCFA en lettres]`;
}

export async function generateFacturePDF(facture: FactureData): Promise<jsPDF> {
  // Sélectionner le template selon l'entité : Madina Infotech par défaut
  const templateKey = facture.entite === 'Madina Infotech' ? 'madina' : 'facture_groupmi';
  const { doc, template } = await createPDFWithTemplate(templateKey);

  const margin = template.marges.gauche;
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = template.marges.haut;

  // 1. Client en haut à droite
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  const clientX = pageWidth - margin - 60;
  doc.setFont('helvetica', 'bold');
  doc.text('Client :', clientX, yPos);
  yPos += 6;

  doc.setFont('helvetica', 'normal');
  doc.text(facture.client_nom || '—', clientX, yPos);
  yPos += 5;

  if (facture.client_adresse) {
    doc.text(facture.client_adresse, clientX, yPos);
    yPos += 5;
  }

  if (facture.client_telephone) {
    doc.text(`Tel : ${facture.client_telephone}`, clientX, yPos);
    yPos += 5;
  }

  if (facture.client_ninea) {
    doc.text(`NINEA : ${facture.client_ninea}`, clientX, yPos);
    yPos += 5;
  }

  // 2. Titre centré, en gras et souligné
  yPos = template.marges.haut + 10;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  const titre = `FACTURE N° ${facture.numero}`;
  const titreWidth = doc.getTextWidth(titre);
  const titreX = (pageWidth - titreWidth) / 2;
  doc.text(titre, titreX, yPos);
  yPos += 8;

  // Souligner le titre
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(titreX, yPos, titreX + titreWidth, yPos);
  yPos += 15;

  // 3. Ref / Objet, Date, Échéance, Pôle
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  if (facture.ref_objet) {
    doc.text(`Réf / Objet : ${facture.ref_objet}`, margin, yPos);
    yPos += 6;
  }

  doc.text(`Date : ${formatDatePdf(facture.date_emission)}`, margin, yPos);
  yPos += 6;

  if (facture.date_echeance) {
    doc.text(`Échéance : ${formatDatePdf(facture.date_echeance)}`, margin, yPos);
    yPos += 6;
  }

  if (facture.pole) {
    doc.text(`Pôle : ${facture.pole.charAt(0).toUpperCase() + facture.pole.slice(1)}`, margin, yPos);
    yPos += 6;
  }

  yPos += 10;

  // 4. Tableau des lignes
  const tableData = facture.lignes.map((ligne, index) => [
    index + 1,
    ligne.designation,
    ligne.description || '',
    ligne.quantite,
    formatMontantPdf(ligne.prix_unitaire),
    formatMontantPdf(ligne.total_ht),
  ]);

  const tableConfig = {
    startY: yPos,
    head: [['#', 'Désignation', 'Description', 'Qté', 'P.U. HT', 'Total HT']],
    body: tableData,
    theme: 'grid' as const,
    headStyles: {
      fillColor: [...PDF_COLORS.header] as [number, number, number],
      textColor: [...PDF_COLORS.headerText] as [number, number, number],
      fontStyle: 'bold' as const,
      fontSize: 9,
      cellPadding: 3,
      halign: 'center' as const,
      valign: 'middle' as const,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      halign: 'left' as const,
      valign: 'middle' as const,
      lineColor: [...PDF_COLORS.border] as [number, number, number],
      lineWidth: 0.5,
      overflow: 'linebreak' as const,
    },
    alternateRowStyles: {
      fillColor: [...PDF_COLORS.alternateRow] as [number, number, number],
    },
    margin: { top: template.marges.haut, bottom: template.marges.bas, left: margin, right: margin },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' as const }, // #
      1: { cellWidth: 50 }, // Désignation
      2: { cellWidth: 40 }, // Description
      3: { cellWidth: 15, halign: 'center' as const }, // Qté
      4: { cellWidth: 30, halign: 'right' as const }, // P.U. HT
      5: { cellWidth: 30, halign: 'right' as const }, // Total HT
    },
    willDrawPage: (data: any) => {
      // Le fond est déjà dessiné par createPDFWithTemplate
      // Pas besoin de le redessiner ici
    },
    didDrawPage: (data: any) => {
      const totalPages = data.doc.internal.getNumberOfPages();
      const currentPage = data.doc.internal.getCurrentPageInfo().pageNumber;
      addPagination(data.doc, currentPage, totalPages, template);
    },
  };

  autoTable(doc, tableConfig);

  // Récupérer la position après le tableau
  yPos = (doc as any).lastAutoTable.finalY + 15;

  // 5. Totaux
  const totauxX = pageWidth - margin - 70;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text(`Total HT :`, totauxX, yPos);
  doc.text(formatMontantPdf(facture.total_ht), pageWidth - margin, yPos, { align: 'right' });
  yPos += 6;

  if (facture.remise && facture.remise > 0) {
    doc.text(`Remise :`, totauxX, yPos);
    doc.text(formatMontantPdf(facture.remise), pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  }

  doc.text(`TVA (18%) :`, totauxX, yPos);
  doc.text(formatMontantPdf(facture.tva), pageWidth - margin, yPos, { align: 'right' });
  yPos += 8;

  // TOTAL TTC en gras et fond coloré
  doc.setFillColor(...PDF_COLORS.totalRow);
  doc.rect(totauxX - 5, yPos - 5, 75, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`TOTAL TTC :`, totauxX, yPos);
  doc.text(formatMontantPdf(facture.total_ttc), pageWidth - margin, yPos, { align: 'right' });
  yPos += 15;

  // Déjà payé et Reste à payer
  if (facture.deja_paye && facture.deja_paye > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Déjà payé :`, totauxX, yPos);
    doc.text(formatMontantPdf(facture.deja_paye), pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;

    const reste = facture.total_ttc - facture.deja_paye;
    doc.setFont('helvetica', 'bold');
    doc.text(`Reste à payer :`, totauxX, yPos);
    doc.text(formatMontantPdf(reste), pageWidth - margin, yPos, { align: 'right' });
    yPos += 15;
  }

  // 6. Coût et règlement
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  const montantLettres = nombreEnLettres(facture.total_ttc);
  doc.text(`Coût et règlement : Le montant est arrêté à : ${montantLettres} (${formatMontantPdf(facture.total_ttc)}) TTC.`, margin, yPos);
  yPos += 10;

  // 7. Conditions de paiement et notes client
  if (facture.conditions_paiement) {
    doc.text(`Conditions de paiement : ${facture.conditions_paiement}`, margin, yPos);
    yPos += 6;
  }

  if (facture.notes_client) {
    const splitNotes = doc.splitTextToSize(facture.notes_client, pageWidth - margin * 2);
    doc.text(splitNotes, margin, yPos);
    yPos += splitNotes.length * 5 + 5;
  }

  // 8. Signature (ne doit pas être coupé entre deux pages)
  const currentPageHeight = doc.internal.pageSize.getHeight();
  const signatureY = currentPageHeight - template.marges.bas - 20;
  if (yPos > signatureY - 30) {
    doc.addPage();
    yPos = template.marges.haut + 20;
  }

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Fait à Thiès le ${formatDatePdf(facture.date_emission)}`, margin, signatureY);
  doc.text(`Le Directeur Général`, pageWidth - margin - 40, signatureY);

  // Espace pour signature
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(pageWidth - margin - 40, signatureY + 15, pageWidth - margin, signatureY + 15);

  return doc;
}
