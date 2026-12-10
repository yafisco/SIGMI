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
    console.log(`Tentative chargement: ${path}`);

    const { data: imageData, error: imageError } = await supabase
      .storage
      .from('templates')
      .download(path);

    if (imageError) {
      console.error(`Erreur chargement ${path}:`, imageError);
      return null;
    }

    console.log(`Image ${path} chargée avec succès, taille: ${imageData.size}`);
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
    console.log('Début génération PDF prospects');

    // Lister les fichiers dans le bucket pour debug
    const { data: files, error: filesError } = await supabase
      .storage
      .from('templates')
      .list('pdf');

    if (filesError) {
      console.error('Erreur liste fichiers:', filesError);
    } else {
      console.log('Fichiers dans templates/pdf:', files.map(f => f.name));
    }

    // Charger les prospects
    const { data: prospects, error: prospectsError } = await supabase
      .from('clients')
      .select('*')
      .eq('statut', 'prospect')
      .order('nom');

    if (prospectsError) {
      console.error('Erreur chargement prospects:', prospectsError);
      throw prospectsError;
    }

    console.log(`Prospects chargés: ${prospects?.length || 0}`);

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
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(47, 59, 76);
    doc.text('GROUP MI', 15, 15);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Diversifier, innover, impacter', 15, 20);

    doc.setFontSize(7);
    doc.setTextColor(80, 80, 80);
    doc.text('Ingénierie Informatique | Génie Civil & BTP | Transition Energétique | Trading International | Agro Business', 15, 25);

    // Date (positionnée selon le template)
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Fait à Thiès le ' + new Date().toLocaleDateString('fr-FR'), 200, 50);

    // Tableau des prospects (positionné selon le template)
    const tableData = prospects.map((prospect, index) => [
      (index + 1).toString(),
      prospect.nom || 'N/A',
      prospect.email || 'N/A',
      prospect.telephone || 'N/A',
      prospect.ville || 'N/A',
      prospect.secteur || 'N/A',
    ]);

    console.log(`Tableau généré: ${tableData.length} lignes`);

    autoTable(doc, {
      startY: 70,
      head: [['#', 'Nom', 'Email', 'Téléphone', 'Ville', 'Secteur']],
      body: tableData,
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
        1: { halign: 'left', cellWidth: 50 },
        2: { halign: 'left', cellWidth: 50 },
        3: { halign: 'left', cellWidth: 30 },
        4: { halign: 'left', cellWidth: 30 },
        5: { halign: 'left', cellWidth: 30 },
      },
    });

    // Signature (positionnée selon le template)
    const finalY = (doc as any).lastAutoTable.finalY || 200;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Le Directeur Général', 200, finalY + 20);

    // Footer avec informations de contact
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text('Holding GROUP MI, Dixième RIAOM, Derrière la Manufacture, Thiès, Sénégal', 15, 200);
    doc.text('RC: SN DKR 2026 -B - 16607 | NINEA: 013042817 2V2', 15, 203);
    doc.text('Tel: 77 450 20 32 | Email: info@madinainfotech.com', 15, 206);

    // Retourner le PDF
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    console.log('PDF généré, taille:', pdfBuffer.length);

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="prospects.pdf"',
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF prospects:', error);
    return NextResponse.json({ error: 'Erreur génération PDF', details: String(error) }, { status: 500 });
  }
}
