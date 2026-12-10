import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Formatage correct (corrige le bug « 150/000,00 »)
const formatMontant = (n: number | string): string =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
    .format(Math.round(Number(n) || 0))
    .replace(/[\u00A0\u202F]/g, ' '); // espaces insécables -> espace normal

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

    // Créer le PDF avec les coordonnées exactes du template
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const PAGE = { w: 210, h: 297 };
    const ZONE = { gauche: 15, droite: 195, haut: 55, bas: 262 };
    const TABLE_X = 15.1;
    const TAILLE = 10;

    // Charger le template en fond de page
    const templateImage = await loadImageFromBucket('template_vierge');
    if (!templateImage) {
      console.warn('Template template_vierge non chargé, utilisation sans fond');
    } else {
      doc.addImage(templateImage, 'PNG', 0, 0, PAGE.w, PAGE.h, 'fond', 'FAST');
    }

    doc.setFont('helvetica', 'normal').setFontSize(TAILLE).setTextColor(0);

    // Client (en haut à droite, comme le code donné)
    doc.text('Client :', 185, 72.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    if (vente.clients) {
      const blocClient = [vente.clients.nom, vente.clients.adresse, vente.clients.telephone].filter(Boolean) as string[];
      doc.text(blocClient, 185, 78, { align: 'right' });
    }

    // Titre centré, gras, souligné
    const titre = `Facture N° ${vente.numero}`;
    doc.setFontSize(12);
    doc.text(titre, PAGE.w / 2, 98, { align: 'center' });
    const tw = doc.getTextWidth(titre);
    doc.setLineWidth(0.3).line(PAGE.w / 2 - tw / 2, 99.2, PAGE.w / 2 + tw / 2, 99.2);
    doc.setFontSize(TAILLE);

    // Ref + date
    doc.text('Ref :', 15, 117);
    doc.setFont('helvetica', 'normal');
    doc.text('', 25, 117); // objet vide si pas de ref
    doc.text(`Date : ${new Date(vente.date).toLocaleDateString('fr-FR')}`, 185, 117, { align: 'right' });

    // Total
    const totalHT = lignes.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
    const tva = 0; // Pas de TVA pour l'instant
    const ttc = totalHT + tva;

    // Tableau avec les colonnes exactes
    const COLS = [
      { titre: 'N°', w: 12.0, align: 'center' },
      { titre: 'Désignation', w: 56.0, align: 'left' },
      { titre: 'Dimensions', w: 24.0, align: 'left' },
      { titre: 'Quantité', w: 20.0, align: 'center' },
      { titre: 'Prix unitaire\n(F CFA)', w: 28.9, align: 'right' },
      { titre: 'Montant\n(F CFA)', w: 28.9, align: 'right' },
    ];

    const body = lignes.map((l, i) => [
      String(i + 1).padStart(2, '0'),
      l.designation || '',
      '',
      formatMontant(l.quantite),
      formatMontant(l.prix_unitaire),
      formatMontant(l.quantite * l.prix_unitaire),
    ]);

    const foot: any[] = [];
    const ligneTotal = (libelle: string, valeur: number, gras = false) => [
      { content: libelle, colSpan: 5, styles: { halign: 'right', fontStyle: gras ? 'bold' : 'normal' } },
      { content: formatMontant(valeur), styles: { halign: 'right', fontStyle: gras ? 'bold' : 'normal' } },
    ];
    foot.push(ligneTotal('TOTAL GÉNÉRAL', ttc, true));

    autoTable(doc, {
      startY: 125.3,
      head: [COLS.map((c) => c.titre)],
      body,
      foot,
      showFoot: 'lastPage',
      showHead: 'everyPage',
      margin: { left: TABLE_X, right: PAGE.w - (TABLE_X + 169.8), top: ZONE.haut, bottom: PAGE.h - ZONE.bas },
      tableWidth: 169.8,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: TAILLE,
        textColor: 0,
        lineColor: 0,
        lineWidth: 0.25,
        cellPadding: { top: 2.2, bottom: 2.2, left: 1.8, right: 1.8 },
        valign: 'middle',
        overflow: 'linebreak',
        minCellHeight: 8.9,
      },
      headStyles: { fillColor: 255, textColor: 0, fontStyle: 'bold', halign: 'center', minCellHeight: 14.8 },
      footStyles: { fillColor: 255, textColor: 0, minCellHeight: 9 },
      bodyStyles: { fillColor: 255 },
      columnStyles: Object.fromEntries(COLS.map((c, i) => [i, { cellWidth: c.w, halign: c.align }])),
      willDrawPage: (data: { pageNumber: number }) => {
        if (data.pageNumber > 1 && templateImage) {
          doc.addImage(templateImage, 'PNG', 0, 0, PAGE.w, PAGE.h, 'fond', 'FAST');
        }
      },
    });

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

    // Bloc « Coût et règlement » + signature
    let y = (doc as any). lastAutoTable.finalY + 10;
    const montant = ttc;
    const lignesLettres = doc.splitTextToSize(`${formatMontant(montant)} francs CFA`, 165);
    const hauteurBloc = 12 + lignesLettres.length * 5 + 12 + 8;
    if (y + hauteurBloc > ZONE.bas) {
      doc.addPage();
      if (templateImage) {
        doc.addImage(templateImage, 'PNG', 0, 0, PAGE.w, PAGE.h, 'fond', 'FAST');
      }
      y = ZONE.haut + 5;
    }

    doc.setFont('helvetica', 'normal');
    doc.text('Coût et règlement :', 17.5, y);
    doc.line(17.5, y + 1, 17.5 + doc.getTextWidth('Coût et règlement :'), y + 1);
    doc.text('Le montant est arrêté à :', 17.5, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(lignesLettres, 17.5, y + 12);

    y += 12 + lignesLettres.length * 5 + 12;
    doc.setFont('helvetica', 'normal');
    doc.text(`Fait à Thiès le ${new Date(vente.date).toLocaleDateString('fr-FR')}`, 185, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    const dg = 'Le Directeur Général';
    doc.text(dg, 185, y + 6, { align: 'right' });
    doc.line(185 - doc.getTextWidth(dg), y + 7.2, 185, y + 7.2);

    // Pagination
    const n = doc.getNumberOfPages();
    if (n > 1) {
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(120);
        doc.text(`Page ${i} / ${n}`, 195, 265, { align: 'right' });
      }
    }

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
