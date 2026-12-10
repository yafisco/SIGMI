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
    console.log('Début génération PDF catalogue');

    // Charger les produits avec les fournisseurs
    const { data: produits, error: produitsError } = await supabase
      .from('produits')
      .select('*, fournisseurs(raison_sociale)')
      .eq('actif', true)
      .order('designation');

    if (produitsError) {
      console.error('Erreur chargement produits:', produitsError);
      throw produitsError;
    }

    console.log(`Produits chargés: ${produits?.length || 0}`);

    // Créer le PDF en format paysage
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const margin = 15;
    let yPos = margin;

    // Ajouter le template en fond de page
    const templateImage = await loadImageFromBucket('template_vierge_paysage');
    if (templateImage) {
      doc.addImage(templateImage, 'PNG', 0, 0, 297, 210);
      console.log('Template ajouté');
    } else {
      console.log('Template non trouvé, utilisation fallback');
    }

    // Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Date : ${new Date().toLocaleDateString('fr-FR')}`, margin, yPos);
    yPos += 10;

    // Tableau des produits
    const tableData = produits.map((produit, index) => [
      (index + 1).toString(),
      produit.reference || 'N/A',
      produit.designation || 'N/A',
      produit.fournisseurs?.raison_sociale || 'N/A',
      produit.pole || 'N/A',
      formatMontant(produit.prix_unitaire),
    ]);

    console.log(`Tableau généré: ${tableData.length} lignes`);

    autoTable(doc, {
      startY: yPos,
      head: [['#', 'Réf.', 'Désignation', 'Fournisseur', 'Pôle', 'Prix Unitaire']],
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
        1: { halign: 'center', cellWidth: 20 },
        2: { halign: 'left', cellWidth: 60 },
        3: { halign: 'left', cellWidth: 40 },
        4: { halign: 'left', cellWidth: 30 },
        5: { halign: 'right', cellWidth: 30 },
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
    console.log('PDF généré, taille:', pdfBuffer.length);

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="catalogue.pdf"',
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF catalogue:', error);
    return NextResponse.json({ error: 'Erreur génération PDF', details: String(error) }, { status: 500 });
  }
}

function formatMontant(montant: number): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(montant) + ' FCFA';
}
