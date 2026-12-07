import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createPDFWithTemplate, addPagination, PDF_TEMPLATES } from './pdfLayout';

export async function generateFacturePDF(facture: any, lignes: any[], entite: string) {
  // Sélectionner le template selon l'entité
  const templateKey = entite === 'Madina Infotech' ? 'madina' : 'facture_groupmi';
  const template = PDF_TEMPLATES[templateKey];

  const { doc } = await createPDFWithTemplate(templateKey);

  const margin = template.marges.gauche;
  let yPos = template.marges.haut;
  
  // Titre de la facture
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`FACTURE N° ${facture.numero}`, margin, yPos);
  yPos += 10;
  
  // Informations client
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Client: ${facture.client_nom || '-'}`, margin, yPos);
  yPos += 6;
  doc.text(`Date: ${new Date(facture.date_emission).toLocaleDateString('fr-FR')}`, margin, yPos);
  yPos += 6;
  if (facture.date_echeance) {
    doc.text(`Échéance: ${new Date(facture.date_echeance).toLocaleDateString('fr-FR')}`, margin, yPos);
    yPos += 6;
  }
  yPos += 10;
  
  // Tableau des lignes
  const tableData = lignes.map((ligne, index) => [
    index + 1,
    ligne.designation || '-',
    ligne.quantite || 0,
    ligne.prix_unitaire ? `${ligne.prix_unitaire.toLocaleString('fr-FR')} FCFA` : '-',
    ligne.quantite && ligne.prix_unitaire ? `${(ligne.quantite * ligne.prix_unitaire).toLocaleString('fr-FR')} FCFA` : '-',
  ]);
  
  const tableConfig = {
    startY: yPos,
    head: [['#', 'Désignation', 'Quantité', 'P.U. HT', 'Total HT']],
    body: tableData,
    theme: 'grid' as const,
    headStyles: {
      fillColor: [60, 60, 60],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
      cellPadding: 6,
      halign: 'center',
    },
    styles: {
      fontSize: 9,
      cellPadding: 5,
      halign: 'left' as const,
      lineColor: [200, 200, 200] as [number, number, number],
      lineWidth: 0.1,
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    margin: { top: yPos, left: margin, right: template.marges.droite, bottom: 50 },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 60 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 35, halign: 'right' },
      4: { cellWidth: 35, halign: 'right' },
    },
  };
  
  autoTable(doc, tableConfig as any);
  
  // Totaux
  const finalY = (doc as any).lastAutoTable.finalY + 15;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total HT: ${facture.montant_ht?.toLocaleString('fr-FR')} FCFA`, margin, finalY);
  doc.text(`TVA (${facture.tva}%): ${facture.montant_tva?.toLocaleString('fr-FR')} FCFA`, margin, finalY + 7);
  doc.setFontSize(12);
  doc.setTextColor(0, 100, 0);
  doc.text(`Total TTC: ${facture.montant_ttc?.toLocaleString('fr-FR')} FCFA`, margin, finalY + 14);
  
  // Pagination
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addPagination(doc, i, totalPages, template);
  }
  
  return doc;
}
