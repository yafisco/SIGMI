import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { genererFacturePdf, FacturePdfData } from '@/lib/pdf/facturePdf';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function versPdfData(vente: any, lignes: any[]): FacturePdfData {
  // Vérifier qu'il y a des lignes
  const lignesProduit = lignes.filter((l: any) => l.type_ligne === 'produit');
  if (lignesProduit.length === 0) {
    throw new Error('La facture ne contient aucune ligne de produit');
  }

  return {
    numero: vente.numero,
    date: new Date(vente.date).toLocaleDateString('fr-FR'),
    objet: vente.objet || '',
    client: {
      nom: vente.clients?.nom || '',
      adresse: vente.clients?.adresse,
      telephone: vente.clients?.telephone,
    },
    lignes: lignesProduit.map((l: any) => ({
      designation: l.designation || '',
      dimensions: '',
      quantite: Number(l.quantite) || 0,
      prixUnitaire: Number(l.prix_unitaire) || 0,
    })),
    tauxTva: 0,
  };
}

async function chargerFond(imageName: string): Promise<string> {
  const path = `pdf/${imageName}.png`;
  const { data } = supabase.storage.from('templates').getPublicUrl(path);
  const response = await fetch(data.publicUrl);
  if (!response.ok) throw new Error(`Impossible de charger ${path}`);
  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  return `data:image/png;base64,${base64}`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  console.log('=== Début génération PDF facture ===');
  console.log('ID facture:', id);

  try {
    // Charger la facture avec le client
    const { data: vente, error: venteError } = await supabase
      .from('ventes')
      .select(`
        *,
        clients (*)
      `)
      .eq('id', id)
      .single();

    console.log('venteError:', venteError);
    console.log('vente:', vente);

    if (venteError || !vente) {
      console.error('Facture non trouvée, venteError:', venteError);
      return NextResponse.json({ error: 'Facture non trouvée', details: venteError?.message }, { status: 404 });
    }

    // Charger les lignes séparément (pas de relation FK dans le schéma)
    const { data: lignes, error: lignesError } = await supabase
      .from('lignes_vente')
      .select('*')
      .eq('vente_id', id);

    console.log('lignesError:', lignesError);
    console.log('lignes:', lignes);

    if (lignesError) {
      console.error('Erreur chargement lignes:', lignesError);
      return NextResponse.json({ error: 'Erreur chargement lignes', details: lignesError.message }, { status: 500 });
    }

    // Diagnostic : afficher les données brutes
    const factureBrute = { vente, lignes };
    console.log('=== DONNÉES FACTURE ===');
    console.log(JSON.stringify(factureBrute, null, 2));

    // Mapper les données pour genererFacturePdf
    const data = versPdfData(vente, lignes || []);

    // Charger le fond et générer le PDF
    console.log('Chargement du fond template_vierge...');
    const fond = await chargerFond('template_vierge');
    console.log('Fond chargé, génération PDF...');
    const doc = genererFacturePdf(data, fond);

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    console.log('=== PDF généré avec succès ===');
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="facture-${vente.numero}.pdf"`,
      },
    });
  } catch (error) {
    console.error('=== Erreur génération PDF ===', error);
    return NextResponse.json({ error: 'Erreur génération PDF', details: String(error) }, { status: 500 });
  }
}
