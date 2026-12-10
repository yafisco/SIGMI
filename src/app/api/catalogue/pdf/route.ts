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
    const path = `pdf/${imageName}.png`;
    const { data } = supabase
      .storage
      .from('templates')
      .getPublicUrl(path);

    const publicUrl = data.publicUrl;
    console.log(`URL publique: ${publicUrl}`);

    const response = await fetch(publicUrl);
    if (!response.ok) {
      console.warn(`Erreur fetch ${publicUrl}: ${response.status}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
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
      .select('*, fournisseurs(raison_sociale), stock_actuel')
      .eq('actif', true)
      .order('designation');

    if (produitsError) {
      console.error('Erreur chargement produits:', produitsError);
      throw produitsError;
    }

    console.log(`Produits chargés: ${produits?.length || 0}`);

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

    // Ajouter le template en fond de page
    const templateImage = await loadImageFromBucket('template_vierge_paysage');
    if (templateImage) {
      doc.addImage(templateImage, 'PNG', 0, 0, 297, 210);
      console.log('Template ajouté');
    } else {
      console.log('Template non trouvé, utilisation fallback');
    }

    // Logo et en-tête GROUP MI (ajoutés au-dessus du template)
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(47, 59, 76);
    doc.text('GROUP MI', 15, 18);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Diversifier, innover, impacter', 15, 24);

    doc.setFontSize(7);
    doc.setTextColor(80, 80, 80);
    doc.text('Ingénierie Informatique | Génie Civil & BTP | Transition Energétique | Trading International | Agro Business', 15, 30);

    // Titre du catalogue (après l'entête)
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('CATALOGUE DES PRODUITS', 148.5, 45, { align: 'center' });

    // Date (positionnée selon le template)
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Fait à Thiès le ' + new Date().toLocaleDateString('fr-FR'), 260, 50);

    // Tableau des produits (positionné selon le template)
    const tableData = produits.map((produit, index) => [
      (index + 1).toString(),
      produit.reference || 'N/A',
      produit.designation || 'N/A',
      produit.fournisseurs?.raison_sociale || 'N/A',
      produit.pole || 'N/A',
      produit.stock_actuel?.toString() || '0',
      formatMontant(produit.prix_unitaire),
    ]);

    console.log(`Tableau généré: ${tableData.length} lignes`);

    autoTable(doc, {
      startY: 60,
      head: [['#', 'Réf.', 'Désignation', 'Fournisseur', 'Catégorie', 'Stock', 'Prix Unitaire']],
      body: tableData,
      theme: 'plain',
      styles: {
        fontSize: 9,
        cellPadding: 3,
        valign: 'middle',
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [245, 245, 245],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { halign: 'center', cellWidth: 18 },
        2: { halign: 'left', cellWidth: 55 },
        3: { halign: 'left', cellWidth: 35 },
        4: { halign: 'left', cellWidth: 28 },
        5: { halign: 'center', cellWidth: 15 },
        6: { halign: 'right', cellWidth: 25 },
      },
    });

    // Signature (positionnée selon le template)
    const finalY = (doc as any).lastAutoTable.finalY || 200;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Le Directeur Général', 200, finalY + 25);

    // Footer avec informations de contact
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text('Holding GROUP MI, Dixième RIAOM, Derrière la Manufacture, Thiès, Sénégal', 15, 198);
    doc.text('RC: SN DKR 2026 -B - 16607 | NINEA: 013042817 2V2', 15, 201);
    doc.text('Tel: 77 450 20 32 | Email: info@madinainfotech.com', 15, 204);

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
