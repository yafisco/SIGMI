import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function loadTemplateFromBucket(templateName: string): Promise<{ html: string; css: string } | null> {
  try {
    const { data: htmlData, error: htmlError } = await supabase
      .storage
      .from('templates')
      .download(`${templateName}.html`);

    if (htmlError) {
      console.warn(`Template ${templateName}.html non trouvé, utilisation du template par défaut`);
      return null;
    }

    const htmlText = await htmlData.text();

    const { data: cssData, error: cssError } = await supabase
      .storage
      .from('templates')
      .download(`${templateName}.css`);

    let cssText = '';
    if (!cssError && cssData) {
      cssText = await cssData.text();
    }

    return { html: htmlText, css: cssText };
  } catch (error) {
    console.error('Erreur chargement template:', error);
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    // Charger la facture avec le client
    const { data: vente, error: venteError } = await supabase
      .from('ventes')
      .select('*, clients(*)')
      .eq('id', id)
      .single();

    if (venteError || !vente) {
      return NextResponse.json({ error: 'Facture non trouvée' }, { status: 404 });
    }

    // Charger les lignes
    const { data: lignes, error: lignesError } = await supabase
      .from('lignes_vente')
      .select('*')
      .eq('vente_id', id);

    if (lignesError) throw lignesError;

    // Charger le template depuis le bucket
    const template = await loadTemplateFromBucket('facture_template');

    // Créer le PDF
    const doc = new jsPDF();
    const margin = 15;
    let yPos = margin;

    // Header
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(47, 59, 76);
    doc.text('GROUP MI', margin, yPos);
    yPos += 10;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('CRM Gestion Commerciale', margin, yPos);
    yPos += 15;

    // Titre centré
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(47, 59, 76);
    const title = `FACTURE N° ${vente.numero}`;
    const titleWidth = doc.getTextWidth(title);
    doc.text(title, (doc.internal.pageSize.getWidth() - titleWidth) / 2, yPos);
    yPos += 15;

    // Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Date : ${new Date(vente.date).toLocaleDateString('fr-FR')}`, margin, yPos);
    yPos += 10;

    // Client
    if (vente.clients) {
      doc.text(`Client : ${vente.clients.nom}`, margin, yPos);
      yPos += 10;
    }

    // Tableau des lignes
    const tableData = lignes.map((ligne, index) => [
      (index + 1).toString(),
      ligne.reference || 'N/A',
      ligne.designation || 'N/A',
      ligne.quantite.toString(),
      formatMontant(ligne.prix_unitaire),
      formatMontant(ligne.quantite * ligne.prix_unitaire),
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [['#', 'Réf.', 'Désignation', 'Quantité', 'P.U. HT', 'Total HT']],
      body: tableData,
      foot: [
        ['', '', '', '', 'Total', formatMontant(vente.total)],
      ],
      theme: 'grid',
      styles: {
        fontSize: 9,
        cellPadding: 3,
        valign: 'middle',
        lineColor: [184, 194, 207],
        lineWidth: 0.5,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [47, 59, 76],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [47, 59, 76],
        fontStyle: 'bold',
      },
    });

    // Footer
    const finalY = (doc as any).lastAutoTable.finalY || yPos;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(
      'GROUP MI - CRM Gestion Commerciale',
      margin,
      doc.internal.pageSize.getHeight() - 15
    );

    // Retourner le PDF
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="facture-${vente.numero}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF:', error);
    return NextResponse.json({ error: 'Erreur génération PDF' }, { status: 500 });
  }
}

function formatMontant(montant: number): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(montant) + ' FCFA';
}
