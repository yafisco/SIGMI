import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ajouterTitreListe, ajouterLigneInfo, getTableauStartY } from '@/lib/pdf/pdfLayoutListes';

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

    // Télécharger l'image depuis l'URL publique
    const response = await fetch(publicUrl);
    if (!response.ok) {
      console.warn(`Erreur fetch ${publicUrl}: ${response.status}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    console.log(`Image ${path} chargée avec succès, taille: ${arrayBuffer.byteLength}`);
    return `data:image/png;base64,${base64}`;
  } catch (error) {
    console.error('Erreur chargement image:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log('=== Début génération PDF prospects ===');

    // Charger les prospects avec tous les champs nécessaires
    const { data: prospects, error: prospectsError } = await supabase
      .from('clients')
      .select('nom, email, telephone, ville, secteur_activite, interlocuteur, fonction')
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
      console.log('Template template_vierge_paysage ajouté avec succès');
    } else {
      console.log('Template template_vierge_paysage non trouvé, utilisation fallback');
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

    console.log('En-tête ajouté');

    // Titre de la liste (après l'entête, sous le trait bleu)
    ajouterTitreListe(doc, 'LISTE DES PROSPECTS', 'paysage');

    // Date et total (positionnées selon le layout standard)
    ajouterLigneInfo(doc, `Fait à Thiès le ${new Date().toLocaleDateString('fr-FR')} | Total: ${prospects?.length || 0}`, 'paysage');

    // Tableau des prospects (positionné selon le layout standard)
    const tableData = prospects.map((prospect, index) => [
      (index + 1).toString(),
      prospect.nom || '-',
      prospect.email || '-',
      prospect.telephone || '-',
      prospect.interlocuteur || '-',
      prospect.fonction || '-',
      prospect.ville || '-',
      prospect.secteur_activite || '-',
    ]);

    console.log(`Tableau généré: ${tableData.length} lignes`);

    autoTable(doc, {
      startY: getTableauStartY('paysage', true),
      head: [['#', 'Nom', 'Email', 'Téléphone', 'Interlocuteur', 'Fonction', 'Ville', 'Secteur']],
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
        1: { halign: 'left', cellWidth: 45 },
        2: { halign: 'left', cellWidth: 40 },
        3: { halign: 'left', cellWidth: 30 },
        4: { halign: 'left', cellWidth: 35 },
        5: { halign: 'left', cellWidth: 30 },
        6: { halign: 'left', cellWidth: 25 },
        7: { halign: 'left', cellWidth: 25 },
      },
    });

    console.log('Tableau ajouté');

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
    console.log('=== PDF généré avec succès, taille:', pdfBuffer.length, '===');

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="prospects.pdf"',
      },
    });
  } catch (error) {
    console.error('=== Erreur génération PDF prospects ===', error);
    return NextResponse.json({ error: 'Erreur génération PDF', details: String(error) }, { status: 500 });
  }
}
