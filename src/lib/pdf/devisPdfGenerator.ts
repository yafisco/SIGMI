import { createPDFWithTemplate, addCenteredTitle, addPagination, formatMontantPdf, formatDatePdf, PDF_COLORS } from './pdfLayout';
import autoTable, { type HookData } from 'jspdf-autotable';
import type { jsPDF } from 'jspdf';
import type { EntiteEmettrice } from '@/types';

declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable: {
      finalY: number;
    };
  }
}

export interface DevisPdfData {
  numero: string;
  date: string;
  date_validite?: string;
  client_nom?: string;
  client_adresse?: string;
  client_telephone?: string;
  client_email?: string;
  pole?: string;
  objet?: string;
  lignes: Array<{
    designation: string;
    description?: string;
    quantite: number;
    prix_unitaire: number;
    remise?: number;
    total_ligne?: number;
  }>;
  total_ht: number;
  remise_globale?: number;
  tva?: number;
  total_ttc: number;
  conditions_paiement?: string;
  notes_client?: string;
  entite?: EntiteEmettrice | null;
}

/**
 * Générer le PDF d'un devis avec le fond/cachet de l'entité émettrice
 * (Madina Infotech ou GROUP MI)
 */
export async function generateDevisPdfWithCachet(devis: DevisPdfData): Promise<import('jspdf').jsPDF> {
  const templateKey = devis.entite?.nom === 'Madina Infotech' ? 'madina' : 'facture_groupmi';
  const { doc, template } = await createPDFWithTemplate(templateKey);

  const margin = template.marges.gauche;
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = template.marges.haut;

  // Bloc client en haut à droite
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  const clientX = pageWidth - margin - 70;
  doc.setFont('helvetica', 'bold');
  doc.text('Client :', clientX, yPos);
  yPos += 6;

  doc.setFont('helvetica', 'normal');
  if (devis.client_nom) {
    doc.text(devis.client_nom, clientX, yPos);
    yPos += 5;
  }
  if (devis.client_adresse) {
    const adresseLines = doc.splitTextToSize(devis.client_adresse, 65);
    doc.text(adresseLines, clientX, yPos);
    yPos += adresseLines.length * 5;
  }
  if (devis.client_telephone) {
    doc.text(`Tél : ${devis.client_telephone}`, clientX, yPos);
    yPos += 5;
  }
  if (devis.client_email) {
    doc.text(devis.client_email, clientX, yPos);
    yPos += 5;
  }

  // Titre centré
  yPos = template.marges.haut + 10;
  addCenteredTitle(doc, `DEVIS N° ${devis.numero}`, yPos, 16);
  yPos += 15;

  // Date, validité, pôle, objet
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text(`Date : ${formatDatePdf(devis.date)}`, margin, yPos);
  yPos += 6;

  if (devis.date_validite) {
    doc.text(`Valable jusqu'au : ${formatDatePdf(devis.date_validite)}`, margin, yPos);
    yPos += 6;
  }

  if (devis.pole) {
    doc.text(`Pôle : ${devis.pole}`, margin, yPos);
    yPos += 6;
  }

  if (devis.objet) {
    doc.text(`Objet : ${devis.objet}`, margin, yPos);
    yPos += 6;
  }

  if (devis.entite) {
    doc.text(`Émis par : ${devis.entite.nom}`, margin, yPos);
    yPos += 6;
  }

  yPos += 8;

  // Tableau des lignes
  const tableData = devis.lignes.map((ligne, index) => {
    const total = ligne.total_ligne ?? ligne.quantite * ligne.prix_unitaire * (1 - (ligne.remise || 0) / 100);
    return [
      (index + 1).toString(),
      ligne.designation + (ligne.description ? `\n${ligne.description}` : ''),
      ligne.quantite.toString(),
      formatMontantPdf(ligne.prix_unitaire),
      (ligne.remise ? `${ligne.remise}%` : '—'),
      formatMontantPdf(total),
    ];
  });

  autoTable(doc, {
    startY: yPos,
    head: [['#', 'Désignation', 'Qté', 'P.U. HT', 'Remise', 'Total HT']],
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
      0: { cellWidth: 10, halign: 'center' as const },
      1: { cellWidth: 65 },
      2: { cellWidth: 18, halign: 'center' as const },
      3: { cellWidth: 30, halign: 'right' as const },
      4: { cellWidth: 20, halign: 'center' as const },
      5: { cellWidth: 32, halign: 'right' as const },
    },
    willDrawPage: () => {},
    didDrawPage: (data: HookData) => {
      const totalPages = data.doc.internal.getNumberOfPages();
      const currentPage = data.doc.internal.getCurrentPageInfo().pageNumber;
      addPagination(data.doc, currentPage, totalPages, template);
    },
  });

  yPos = doc.lastAutoTable.finalY + 12;

  // Totaux
  const totauxX = pageWidth - margin - 75;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text('Total HT :', totauxX, yPos);
  doc.text(formatMontantPdf(devis.total_ht), pageWidth - margin, yPos, { align: 'right' });
  yPos += 6;

  if (devis.remise_globale && devis.remise_globale > 0) {
    doc.text('Remise globale :', totauxX, yPos);
    doc.text(formatMontantPdf(devis.remise_globale), pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  }

  if (devis.tva && devis.tva > 0) {
    doc.text('TVA (18%) :', totauxX, yPos);
    doc.text(formatMontantPdf(devis.tva), pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  }

  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL TTC :', totauxX, yPos);
  doc.text(formatMontantPdf(devis.total_ttc), pageWidth - margin, yPos, { align: 'right' });
  yPos += 15;

  // Conditions de paiement et notes
  doc.setFont('helvetica', 'normal');
  if (devis.conditions_paiement) {
    doc.text(`Conditions de paiement : ${devis.conditions_paiement}`, margin, yPos);
    yPos += 6;
  }

  if (devis.notes_client) {
    const splitNotes = doc.splitTextToSize(devis.notes_client, pageWidth - margin * 2);
    doc.text(splitNotes, margin, yPos);
    yPos += splitNotes.length * 5 + 5;
  }

  // Signature
  const pageHeight = doc.internal.pageSize.getHeight();
  const signatureY = pageHeight - template.marges.bas - 20;
  if (yPos > signatureY - 30) {
    doc.addPage();
    yPos = template.marges.haut + 20;
  }

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Fait à Thiès le ${formatDatePdf(devis.date)}`, margin, signatureY);
  doc.text('Le Directeur Général', pageWidth - margin - 40, signatureY);
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(pageWidth - margin - 40, signatureY + 15, pageWidth - margin, signatureY + 15);

  return doc;
}
