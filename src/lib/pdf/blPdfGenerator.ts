import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createPDFWithTemplate } from './pdfLayout';

interface LigneBL {
  designation: string;
  description?: string;
  qte_commandee: number;
  qte_livree: number;
  numeros_serie?: string[];
}

interface BLData {
  numero: string;
  date_livraison: string;
  client_nom: string;
  adresse_livraison?: string;
  contact_livraison?: string;
  facture_numero?: string;
  ref_bon_commande_client?: string;
  livreur?: string;
  mode_livraison: string;
  observations?: string;
  lignes: LigneBL[];
  estBrouillon: boolean;
}

export async function generateBLPDF(bl: BLData): Promise<jsPDF> {
  const { doc } = await createPDFWithTemplate('portrait');

  // Filigrane BROUILLON si c'est un brouillon
  if (bl.estBrouillon) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(60);
    doc.setTextColor(200, 200, 200);
    doc.text('BROUILLON', pageWidth / 2, pageHeight / 2, {
      align: 'center',
      angle: 45,
    });
    doc.setTextColor(0, 0, 0);
  }

  // Titre
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  const title = `BORDEREAU DE LIVRAISON N° ${bl.numero}`;
  const titleWidth = doc.getTextWidth(title);
  doc.text(title, (doc.internal.pageSize.getWidth() - titleWidth) / 2, 20);

  // Encadrés LIVRAISON et CLIENT côte à côte
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const colWidth = (pageWidth - 2 * margin - 10) / 2;

  let yPos = 35;

  // Encadré LIVRAISON
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(margin, yPos, colWidth, 50);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('LIVRAISON', margin + 5, yPos + 8);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  let deliveryY = yPos + 15;

  const deliveryFields = [
    { label: 'Date', value: new Date(bl.date_livraison).toLocaleDateString('fr-FR') },
    ...(bl.facture_numero ? [{ label: 'Réf. facture', value: bl.facture_numero }] : []),
    ...(bl.ref_bon_commande_client ? [{ label: 'Réf. bon de commande', value: bl.ref_bon_commande_client }] : []),
    ...(bl.livreur ? [{ label: 'Livré par', value: bl.livreur }] : []),
    { label: 'Mode', value: bl.mode_livraison === 'sur site' ? 'Sur site' : bl.mode_livraison === 'retrait_magasin' ? 'Retrait magasin' : 'Transporteur' },
  ];

  deliveryFields.forEach(field => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${field.label} : `, margin + 5, deliveryY);
    doc.setFont('helvetica', 'normal');
    doc.text(field.value, margin + 5 + doc.getTextWidth(`${field.label} : `), deliveryY);
    deliveryY += 6;
  });

  // Encadré CLIENT
  const clientX = margin + colWidth + 10;
  doc.rect(clientX, yPos, colWidth, 50);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('CLIENT', clientX + 5, yPos + 8);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  let clientY = yPos + 15;

  const clientFields = [
    { label: 'Société', value: bl.client_nom },
    ...(bl.contact_livraison ? [{ label: 'Contact', value: bl.contact_livraison }] : []),
    ...(bl.adresse_livraison ? [{ label: 'Adresse', value: bl.adresse_livraison }] : []),
  ];

  clientFields.forEach(field => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${field.label} : `, clientX + 5, clientY);
    doc.setFont('helvetica', 'normal');
    doc.text(field.value, clientX + 5 + doc.getTextWidth(`${field.label} : `), clientY);
    clientY += 6;
  });

  // Tableau des lignes
  yPos += 60;

  const tableData = bl.lignes.map((ligne, index) => [
    (index + 1).toString().padStart(2, '0'),
    ligne.designation,
    ligne.description || '',
    ligne.qte_commandee.toString(),
    ligne.qte_livree.toString(),
    ligne.numeros_serie && ligne.numeros_serie.length > 0 ? ligne.numeros_serie.join('\n') : '',
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [['N°', 'Désignation', 'Description', 'Qté commandée', 'Qté livrée', 'N° de série']],
    body: tableData,
    theme: 'grid' as const,
    styles: {
      fontSize: 9,
      cellPadding: 3,
      valign: 'middle',
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      overflow: 'linebreak' as const,
    },
    headStyles: {
      fillColor: [51, 51, 51],
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12, fontStyle: 'bold' },
      1: { halign: 'left', cellWidth: 50, fontStyle: 'bold' },
      2: { halign: 'left', cellWidth: 40, fontStyle: 'italic', textColor: [100, 100, 100] },
      3: { halign: 'center', cellWidth: 20 },
      4: { halign: 'center', cellWidth: 20 },
      5: { halign: 'left', cellWidth: 35, fontSize: 8 },
    },
    didParseCell: (data) => {
      // Qté livrée inférieure à la qté commandée en orange et gras
      if (data.section === 'body' && data.column.index === 4) {
        const rawValue = data.cell.raw;
        if (rawValue !== null && rawValue !== undefined) {
          const qteLivree = parseInt(String(rawValue));
          const qteCommandee = parseInt(String(tableData[data.row.index][3]));
          if (!isNaN(qteLivree) && !isNaN(qteCommandee) && qteLivree < qteCommandee) {
            data.cell.styles.textColor = [255, 165, 0];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      }
    },
  });

  // Total articles livrés
  const finalY = (doc as any).lastAutoTable.finalY || yPos;
  const totalCommande = bl.lignes.reduce((sum, l) => sum + l.qte_commandee, 0);
  const totalLivree = bl.lignes.reduce((sum, l) => sum + l.qte_livree, 0);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total articles livrés : ${totalLivree} / ${totalCommande}`, margin, finalY + 10);

  // Observations
  if (bl.observations) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Observations : ', margin, finalY + 20);
    doc.setFont('helvetica', 'italic');
    const lines = doc.splitTextToSize(bl.observations, pageWidth - 2 * margin);
    doc.text(lines, margin + doc.getTextWidth('Observations : '), finalY + 20);
  }

  // Thiès, le JJ/MM/AAAA
  const signatureY = bl.observations ? finalY + 40 : finalY + 25;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Thiès, le ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - margin - 20, signatureY, { align: 'right' });

  // Zones de signature côte à côte
  const signatureBlockY = signatureY + 20;
  const signatureBlockWidth = (pageWidth - 2 * margin - 20) / 2;

  // Vérifier si le bloc signature tiendra sur la page actuelle
  const pageHeight = doc.internal.pageSize.getHeight();
  if (signatureBlockY + 60 > pageHeight - 30) {
    doc.addPage();
  }

  const sigY = signatureBlockY + 60 > pageHeight - 30 ? 20 : signatureBlockY;

  // Zone signature Client
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(margin, sigY, signatureBlockWidth, 50);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Le Client', margin + 5, sigY + 8);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Reçu conforme', margin + 5, sigY + 18);
  doc.text('Nom : ............................', margin + 5, sigY + 30);
  doc.text('Date : ............................', margin + 5, sigY + 38);
  doc.text('Signature et cachet', margin + 5, sigY + 46);

  // Zone signature Service Commercial
  const sigX = margin + signatureBlockWidth + 20;
  doc.rect(sigX, sigY, signatureBlockWidth, 50);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Le Service Commercial', sigX + 5, sigY + 8);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nom du livreur ou du commercial : ${bl.livreur || '............................'}`, sigX + 5, sigY + 18);
  doc.text('Signature', sigX + 5, sigY + 38);

  // Pagination
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    (doc as any).setPage(i);
    const pWidth = (doc as any).internal.pageSize.getWidth();
    const pHeight = (doc as any).internal.pageSize.getHeight();
    (doc as any).setFontSize(8);
    (doc as any).setTextColor(150, 150, 150);
    (doc as any).text(`Page ${i} / ${totalPages}`, pWidth - 20 - 15, pHeight - 30 - 5, { align: 'right' });
  }

  return doc;
}
