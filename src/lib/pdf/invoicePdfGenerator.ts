import jsPDF from 'jspdf';
import autoTable, { type HookData } from 'jspdf-autotable';
import type { EntiteEmettrice } from '@/types';
import type { Invoice, InvoiceLine, InvoiceTotals } from '@/lib/services/invoiceService';

declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable: {
      finalY: number;
    };
  }
}

export interface InvoicePdfData {
  numero: string;
  reference?: string;
  date_facture: string;
  date_echeance?: string;
  client_nom?: string;
  client_adresse?: string;
  client_telephone?: string;
  client_email?: string;
  lignes: Array<{
    designation: string;
    description?: string;
    dimensions?: string;
    quantite: number;
    prix_unitaire: number;
    total_ht: number;
  }>;
  totaux: InvoiceTotals;
  notes_client?: string;
  type_document?: 'facture' | 'proforma' | 'avoir';
  entite?: EntiteEmettrice | null;
}

/**
 * Générer le PDF d'une facture avec mise en page propre (sans fond)
 */
export async function generateInvoicePdf(
  entite: EntiteEmettrice,
  invoice: Invoice
): Promise<Blob> {
  const doc = new jsPDF('p', 'mm', 'a4');
  (doc as any).autoTable = autoTable;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let yPos = 20;

  // Convertir Invoice en InvoicePdfData
  // Note: Invoice type doesn't have client_nom, client_adresse, etc. directly
  // These should be fetched separately from the clients table
  const data: InvoicePdfData = {
    numero: invoice.numero_facture || 'BROUILLON',
    reference: invoice.reference,
    date_facture: invoice.date_facture,
    date_echeance: invoice.date_echeance,
    client_nom: undefined, // Would need to fetch from clients table
    client_adresse: undefined,
    client_telephone: undefined,
    client_email: undefined,
    lignes: invoice.lignes.map(l => ({
      designation: l.designation,
      description: l.description,
      dimensions: l.dimensions,
      quantite: l.quantite,
      prix_unitaire: l.prix_unitaire,
      total_ht: l.total_ht,
    })),
    totaux: invoice.totaux,
    notes_client: invoice.notes_client,
    type_document: invoice.type_document,
    entite,
  };

  // En-tête avec logo/entité
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(47, 59, 76);
  doc.text(entite.nom.toUpperCase(), margin, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('Ingénierie Informatique, Génie Civil & BTP, Transition Energétique, Trading International', margin, yPos);
  yPos += 12;

  // Ligne de séparation
  doc.setDrawColor(212, 167, 44);
  doc.setLineWidth(0.5);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 12;

  // Bloc client à droite
  const clientX = pageWidth - margin - 70;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(47, 59, 76);
  doc.text('CLIENT :', clientX, yPos);
  yPos += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  if (data.client_nom) {
    doc.text(data.client_nom, clientX, yPos);
    yPos += 5;
  }
  if (data.client_adresse) {
    const adresseLines = doc.splitTextToSize(data.client_adresse, 65);
    doc.text(adresseLines, clientX, yPos);
    yPos += adresseLines.length * 5;
  }
  if (data.client_telephone) {
    doc.text(`Tél : ${data.client_telephone}`, clientX, yPos);
    yPos += 5;
  }
  if (data.client_email) {
    doc.text(data.client_email, clientX, yPos);
    yPos += 5;
  }

  // Réinitialiser Y pour le titre et les infos facture
  yPos = 55;

  // Titre centré
  const titre = data.type_document === 'facture' ? 'FACTURE' :
                data.type_document === 'proforma' ? 'FACTURE PROFORMA' : 'AVOIR';
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(47, 59, 76);
  doc.text(`${titre} N° ${data.numero}`, pageWidth / 2, yPos, { align: 'center' });
  yPos += 12;

  // Ref, Date, Échéance (gauche)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  if (data.reference) {
    doc.text(`Référence : ${data.reference}`, margin, yPos);
    yPos += 6;
  }
  doc.text(`Date : ${new Date(data.date_facture).toLocaleDateString('fr-FR')}`, margin, yPos);
  yPos += 6;
  if (data.date_echeance) {
    doc.text(`Échéance : ${new Date(data.date_echeance).toLocaleDateString('fr-FR')}`, margin, yPos);
    yPos += 10;
  }

  // Tableau des lignes
  const headers = ['#', 'Désignation', 'Quantité', 'P.U. HT', 'Total HT'];
  const rows = data.lignes.map((ligne, index) => [
    String(index + 1).padStart(2, '0'),
    ligne.designation,
    String(ligne.quantite),
    ligne.prix_unitaire.toLocaleString('fr-FR'),
    ligne.total_ht.toLocaleString('fr-FR'),
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [47, 59, 76],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 9,
    },
    bodyStyles: {
      lineColor: [184, 194, 207],
      lineWidth: 0.5,
      fontSize: 9,
      overflow: 'linebreak' as const,
    },
    alternateRowStyles: {
      fillColor: [244, 246, 249],
    },
    margin: { left: margin, right: margin },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 80 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 35, halign: 'right' },
      4: { cellWidth: 35, halign: 'right' },
    },
    didDrawPage: (data: HookData) => {
      const totalPages = data.doc.internal.getNumberOfPages();
      const currentPage = data.doc.internal.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(`Page ${currentPage} / ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    },
  });

  yPos = doc.lastAutoTable.finalY + 12;

  // Totaux (alignés à droite)
  const totauxX = pageWidth - margin - 75;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text('Total HT :', totauxX, yPos);
  doc.text(data.totaux.total_ht.toLocaleString('fr-FR') + ' FCFA', pageWidth - margin, yPos, { align: 'right' });
  yPos += 6;

  if (data.totaux.remise_globale > 0) {
    doc.text('Remise globale :', totauxX, yPos);
    doc.text(data.totaux.remise_globale.toLocaleString('fr-FR') + ' FCFA', pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  }

  data.totaux.tva_par_taux.forEach(({ taux, montant }) => {
    doc.text(`TVA ${taux}% :`, totauxX, yPos);
    doc.text(montant.toLocaleString('fr-FR') + ' FCFA', pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(47, 59, 76);
  doc.text('TOTAL TTC :', totauxX, yPos);
  doc.text(data.totaux.total_ttc.toLocaleString('fr-FR') + ' FCFA', pageWidth - margin, yPos, { align: 'right' });
  yPos += 10;

  // Montant en lettres
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(9);
  doc.text('Arrêté la présente facture à la somme de :', margin, yPos);
  yPos += 5;
  doc.setFont('helvetica', 'bold');
  doc.text(`${data.totaux.montant_en_lettres} (${data.totaux.total_ttc.toLocaleString('fr-FR')}) FCFA TTC`, margin, yPos);
  yPos += 12;

  // Notes client
  if (data.notes_client) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Notes :', margin, yPos);
    yPos += 5;
    const noteLines = doc.splitTextToSize(data.notes_client, pageWidth - margin * 2);
    doc.text(noteLines, margin, yPos);
    yPos += noteLines.length * 5 + 10;
  }

  // Signature (en bas)
  const signatureY = pageHeight - 40;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Fait à Thiès, le ${new Date(data.date_facture).toLocaleDateString('fr-FR')}`, margin, signatureY);
  doc.setFont('helvetica', 'bold');
  doc.text('Le Directeur Général', margin, signatureY + 7);
  doc.setDrawColor(184, 194, 207);
  doc.line(margin, signatureY + 12, margin + 45, signatureY + 12);

  return doc.output('blob');
}
