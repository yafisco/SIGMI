import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { genererAgrementPdf, AgrementPdfData } from '@/lib/pdf/agrementPdf';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Charger le template depuis le système de fichiers (public/templates)
async function chargerFond(): Promise<string> {
  try {
    const fs = await import('fs');
    const path = await import('path');
    const templatePath = path.join(process.cwd(), 'public', 'templates', 'template_vierge.png');
    const buffer = fs.readFileSync(templatePath);
    const base64 = buffer.toString('base64');
    return `data:image/png;base64,${base64}`;
  } catch (error) {
    console.error('Erreur chargement fond:', error);
    throw new Error('Impossible de charger le template template_vierge.png');
  }
}

// Formater la date en toutes lettres (ex: "11 décembre 2026")
function formaterDateFrancais(date: Date): string {
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('fr-FR', options);
}

// Générer une référence automatique au format AGR-AAAA-0001
async function genererReference(): Promise<string> {
  const annee = new Date().getFullYear();
  const result = await supabase
    .from('demandes_agrement')
    .select('id')
    .gte('created_at', `${annee}-01-01`)
    .lt('created_at', `${annee + 1}-01-01`)
    .order('created_at', { ascending: false })
    .limit(1);

  const count = result.data?.length || 0;
  const numero = (count + 1).toString().padStart(4, '0');
  return "AGR-" + annee + "-" + numero;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID de demande requis' }, { status: 400 });
    }

    // Charger la demande depuis la base
    const { data: demande, error } = await supabase
      .from('demandes_agrement')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !demande) {
      return NextResponse.json({ error: 'Demande non trouvée' }, { status: 404 });
    }

    // Charger le client pour le destinataire
    const { data: client } = await supabase
      .from('clients')
      .select('nom, adresse, ville, pays, structure')
      .eq('id', demande.client_id)
      .single();

    // Extraire la référence et l'objet du libellé (format: "REF - OBJET" ou juste "OBJET")
    const libelleParts = demande.libelle.split(' - ');
    const reference = libelleParts.length > 1 ? libelleParts[0] : await genererReference();
    const objet = libelleParts.length > 1 ? libelleParts.slice(1).join(' - ') : demande.libelle;

    // Construire l'objet AgrementPdfData
    const data: AgrementPdfData = {
      reference: reference,
      destinataire: [
        'Monsieur le Directeur Général',
        ...(client?.structure ? [`de ${client.structure}`] : []),
        ...(client?.ville ? [client.ville] : []),
      ],
      objet: objet || '',
      date: formaterDateFrancais(new Date(demande.created_at)),
      formuleAppel: 'Monsieur le Directeur Général,',
      paragraphes: (demande.decision || '').split('\n\n').filter((p: string) => p.trim()),
      formulePolitesse: 'Je vous prie d\'agréer, Monsieur le Directeur Général, l\'expression de ma haute considération.',
      signataire: { titre: 'Le Directeur Général' },
    };

    // Charger le fond
    const fond = await chargerFond();

    // Générer le PDF
    const doc = genererAgrementPdf(data, fond);

    // Retourner le PDF
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Demande_Agrement_${data.reference}.pdf"`,
      },
    });
  } catch (error: any) {
    console.error('Erreur génération PDF agrément:', error);
    return NextResponse.json({ 
      error: error.message || 'Erreur génération PDF',
      details: String(error)
    }, { status: 500 });
  }
}
