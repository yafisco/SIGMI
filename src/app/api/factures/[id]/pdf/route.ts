import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function loadImageFromBucket(imageName: string): Promise<string | null> {
  try {
    const { data: imageData, error: imageError } = await supabase
      .storage
      .from('templates')
      .download(`${imageName}.png`);

    if (imageError) {
      console.warn(`Image ${imageName}.png non trouvée`);
      return null;
    }

    const arrayBuffer = await imageData.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return `data:image/png;base64,${base64}`;
  } catch (error) {
    console.error('Erreur chargement image:', error);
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

    // Créer le PDF
    const doc = new jsPDF();
    const margin = 15;
    let yPos = margin;

    // Ajouter le template en fond de page
    const templateImage = await loadImageFromBucket('template_facture');
    if (templateImage) {
      doc.addImage(templateImage, 'PNG', 0, 0, 210, 297);
    }

    // Logo et en-tête GROUP MI (ajoutés au-dessus du template)
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(47, 59, 76);
    doc.text('GROUP MI', margin, 15);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Diversifier, innover, impacter', margin, 20);

    doc.setFontSize(7);
    doc.setTextColor(80, 80, 80);
    doc.text('Ingénierie Informatique | Génie Civil & BTP | Transition Energétique | Trading International | Agro Business', margin, 25);

    // Positionner les données selon le template
    // Numéro de facture (case prévue dans le template)
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(vente.numero, 140, 40);

    // Client (case prévue dans le template)
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    if (vente.clients) {
      doc.text(vente.clients.nom, 35, 55);
    }

    // Date (case prévue dans le template)
    doc.setFontSize(10);
    doc.text(new Date(vente.date).toLocaleDateString('fr-FR'), 140, 50);

    // Tableau des lignes (positionné selon le template)
    const tableData = lignes.map((ligne, index) => [
      (index + 1).toString(),
      ligne.reference || 'N/A',
      ligne.designation || 'N/A',
      ligne.quantite.toString(),
      formatMontant(ligne.prix_unitaire),
      formatMontant(ligne.quantite * ligne.prix_unitaire),
    ]);

    autoTable(doc, {
      startY: 70,
      head: [['N°', 'Désignation', 'Réf.', 'Quantité', 'Prix unitaire (F CFA)', 'Montant (F CFA)']],
      body: tableData,
      foot: [
        ['', '', '', '', 'TOTAL GÉNÉRAL', formatMontant(vente.total)],
      ],
      theme: 'plain',
      styles: {
        fontSize: 9,
        cellPadding: 2,
        valign: 'middle',
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'left', cellWidth: 70 },
        2: { halign: 'center', cellWidth: 20 },
        3: { halign: 'center', cellWidth: 15 },
        4: { halign: 'right', cellWidth: 35 },
        5: { halign: 'right', cellWidth: 35 },
      },
    });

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

    // Signature (positionnée selon le template)
    const finalY = (doc as any).lastAutoTable.finalY || 200;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Fait à Thiès le ' + new Date(vente.date).toLocaleDateString('fr-FR'), 140, finalY + 20);
    doc.text('Le Directeur Général', 140, finalY + 40);

    // Footer avec informations de contact
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text('Holding GROUP MI, Dixième RIAOM, Derrière la Manufacture, Thiès, Sénégal', margin, 285);
    doc.text('RC: SN DKR 2026 -B - 16607 | NINEA: 013042817 2V2', margin, 288);
    doc.text('Tel: 77 450 20 32 | Email: info@madinainfotech.com', margin, 291);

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
