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

export async function GET(request: NextRequest) {
  try {
    // Charger les prospects
    const { data: prospects, error: prospectsError } = await supabase
      .from('clients')
      .select('*')
      .eq('statut', 'prospect')
      .order('nom');

    if (prospectsError) throw prospectsError;

    // Charger l'image template depuis le bucket
    const templateImage = await loadImageFromBucket('template_vierge_paysage');

    // Créer le PDF en format paysage
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const margin = 15;
    let yPos = margin;

    // Header avec template
    if (templateImage) {
      doc.addImage(templateImage, 'PNG', 0, 0, 297, 210);
      yPos = 60; // Ajuster la position selon le template
    } else {
      // Fallback texte si pas d'image
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(47, 59, 76);
      doc.text('GROUP MI', margin, yPos);
      yPos += 10;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Liste des Prospects', margin, yPos);
      yPos += 15;
    }

    // Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Date : ${new Date().toLocaleDateString('fr-FR')}`, margin, yPos);
    yPos += 10;

    // Tableau des prospects
    const tableData = prospects.map((prospect, index) => [
      (index + 1).toString(),
      prospect.nom || 'N/A',
      prospect.email || 'N/A',
      prospect.telephone || 'N/A',
      prospect.ville || 'N/A',
      prospect.secteur || 'N/A',
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [['#', 'Nom', 'Email', 'Téléphone', 'Ville', 'Secteur']],
      body: tableData,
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
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'left', cellWidth: 50 },
        2: { halign: 'left', cellWidth: 50 },
        3: { halign: 'left', cellWidth: 30 },
        4: { halign: 'left', cellWidth: 30 },
        5: { halign: 'left', cellWidth: 30 },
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
        'Content-Disposition': 'attachment; filename="prospects.pdf"',
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF prospects:', error);
    return NextResponse.json({ error: 'Erreur génération PDF' }, { status: 500 });
  }
}
