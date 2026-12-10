import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';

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
    // Charger le template depuis le bucket
    const templateImage = await loadImageFromBucket('template_agrement');

    // Créer le PDF
    const doc = new jsPDF();

    // Header avec template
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
