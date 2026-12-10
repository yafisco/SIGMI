import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';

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
    // Créer le PDF en format portrait
    const doc = new jsPDF();

    // Ajouter le template en fond de page
    const templateImage = await loadImageFromBucket('template_agrement');
    if (templateImage) {
      doc.addImage(templateImage, 'PNG', 0, 0, 210, 297);
    } else {
      // Fallback texte si pas d'image
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(47, 59, 76);
      doc.text('GROUP MI', 15, 20);

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Demande d\'Agrément', 15, 30);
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
    doc.text('Fait à Thiès le ' + new Date().toLocaleDateString('fr-FR'), 140, 240);

    // Signature (positionnée selon le template)
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text('Le Directeur Général', 140, 260);

    // Footer avec informations de contact
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text('Holding GROUP MI, Dixième RIAOM, Derrière la Manufacture, Thiès, Sénégal', 15, 285);
    doc.text('RC: SN DKR 2026 -B - 16607 | NINEA: 013042817 2V2', 15, 288);
    doc.text('Tel: 77 450 20 32 | Email: info@madinainfotech.com', 15, 291);

    // Retourner le PDF
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="agrement.pdf"',
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF agrément:', error);
    return NextResponse.json({ error: 'Erreur génération PDF' }, { status: 500 });
  }
}
