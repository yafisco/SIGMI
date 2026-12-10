// lib/pdf/facturePdf.ts — Facture GROUP MI, jumelle du modèle Word
// Fond : template_vierge.png (en-tête + pied de page UNIQUEMENT).
// Tout le reste (libellés, tableau, totaux, signature) est dessiné ici.
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

// ---------- 1. Constantes de mise en page (mesurées sur le Word, en mm) ----------
const PAGE = { w: 210, h: 297 };
const ZONE = { gauche: 15, droite: 195, haut: 55, bas: 262 }; // 262 = au-dessus du pied de page
// Mêmes colonnes et même largeur totale (169,8 mm) que le Word.
// Seule la répartition change : N° réduit au profit de Désignation, pour éviter
// les désignations sur 3 lignes. Pour les largeurs exactes du Word :
// N° 26 | Désignation 29,6 | Dimensions 29,6 | Quantité 28,4 | P.U. 27,9 | Montant 28,3
type Align = "left" | "center" | "right";
const COLS: { titre: string; w: number; align: Align }[] = [
  { titre: "N°",                        w: 12.0, align: "center" },
  { titre: "Désignation",               w: 56.0, align: "left"   },
  { titre: "Dimensions",                w: 24.0, align: "left"   },
  { titre: "Quantité",                  w: 20.0, align: "center" },
  { titre: "Prix unitaire\n(F CFA)",    w: 28.9, align: "right"  },
  { titre: "Montant\n(F CFA)",          w: 28.9, align: "right"  },
];
const TABLE_X = 15.1;
const TAILLE = 10; // pt

// ---------- 2. Formatage (corrige le bug « 150/000,00 ») ----------
export const fmt = (n: number | string): string =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
    .format(Math.round(Number(n) || 0))
    .replace(/[\u00A0\u202F]/g, " "); // espaces insécables -> espace normal

const U: string[] = ["zéro","un","deux","trois","quatre","cinq","six","sept","huit","neuf","dix",
           "onze","douze","treize","quatorze","quinze","seize"];
function sous100(n: number, pluriel = false): string {
  if (n < 17) return U[n];
  if (n < 20) return "dix-" + U[n - 10];
  const d = Math.floor(n / 10), u = n % 10;
  const D: Record<number, string> = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };
  if (d < 7) return D[d] + (u === 0 ? "" : u === 1 ? " et un" : "-" + U[u]);
  if (d === 7) return "soixante" + (u === 1 ? " et onze" : "-" + sous100(10 + u));
  if (d === 8) return "quatre-vingt" + (u === 0 ? (pluriel ? "s" : "") : "-" + U[u]);
  return "quatre-vingt-" + sous100(10 + u);
}
function sous1000(n: number, pluriel: boolean): string {
  const c = Math.floor(n / 100), r = n % 100;
  if (c === 0) return sous100(r, pluriel);
  const cent = c === 1 ? "cent" : U[c] + " cent" + (r === 0 && pluriel ? "s" : "");
  return r ? cent + " " + sous100(r, pluriel) : cent;
}
export function enLettres(valeur: number): string {
  const n = Math.round(Number(valeur) || 0);
  if (n === 0) return "Zéro";
  const mrd = Math.floor(n / 1e9), mio = Math.floor((n % 1e9) / 1e6),
        mil = Math.floor((n % 1e6) / 1000), reste = n % 1000;
  const p: string[] = [];
  if (mrd) p.push(sous1000(mrd, true) + " milliard" + (mrd > 1 ? "s" : ""));
  if (mio) p.push(sous1000(mio, true) + " million" + (mio > 1 ? "s" : ""));
  if (mil) p.push(mil === 1 ? "mille" : sous1000(mil, false) + " mille");
  if (reste) p.push(sous1000(reste, true));
  const s = p.join(" ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------- 3. Génération ----------
export interface LigneFacture {
  designation: string;
  dimensions?: string;
  quantite: number;
  prixUnitaire: number;
}
export interface FacturePdfData {
  numero: string;          // ex. "MI-FAC-2026-0001"
  date: string;            // déjà formatée "JJ/MM/AAAA"
  objet?: string;
  client: { nom: string; adresse?: string; telephone?: string };
  lignes: LigneFacture[];
  tauxTva?: number;        // 0.18, ou 0 si pas de TVA
}

/** @param fondDataUrl  template_vierge.png en dataURL (chargé depuis Supabase) */
export function genererFacturePdf(facture: FacturePdfData, fondDataUrl: string): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const fond = () => doc.addImage(fondDataUrl, "PNG", 0, 0, PAGE.w, PAGE.h, "fond", "FAST"); // alias => image stockée une seule fois
  doc.setFont("helvetica", "normal").setFontSize(TAILLE).setTextColor(0);

  // Page 1 : le fond est dessiné AVANT le contenu
  fond();

  // Client (en haut à droite, comme le Word)
  doc.text("Client :", 185, 72.5, { align: "right" });
  doc.setFont("helvetica", "bold");
  const blocClient = [facture.client.nom, facture.client.adresse, facture.client.telephone].filter(Boolean) as string[];
  doc.text(blocClient, 185, 78, { align: "right" });

  // Titre centré, gras, souligné
  const titre = `Facture N° ${facture.numero}`;
  doc.setFontSize(12);
  doc.text(titre, PAGE.w / 2, 98, { align: "center" });
  const tw = doc.getTextWidth(titre);
  doc.setLineWidth(0.3).line(PAGE.w / 2 - tw / 2, 99.2, PAGE.w / 2 + tw / 2, 99.2);
  doc.setFontSize(TAILLE);

  // Ref + date
  doc.text("Ref :", 15, 117);
  doc.setFont("helvetica", "normal");
  doc.text(facture.objet || "", 25, 117);
  doc.text(`Date : ${facture.date}`, 185, 117, { align: "right" });

  // Lignes et totaux
  const totalHT = facture.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
  const tva = Math.round(totalHT * (facture.tauxTva ?? 0));
  const ttc = totalHT + tva;

  const body = facture.lignes.map((l, i) => [
    String(i + 1).padStart(2, "0"),
    l.designation,
    l.dimensions || "",
    fmt(l.quantite),
    fmt(l.prixUnitaire),
    fmt(l.quantite * l.prixUnitaire),
  ]);

  const foot: any[] = [];
  const ligneTotal = (libelle: string, valeur: number, gras = false) => [
    { content: libelle, colSpan: 5, styles: { halign: "right" as const, fontStyle: (gras ? "bold" : "normal") as "bold" | "normal" } },
    { content: fmt(valeur), styles: { halign: "right" as const, fontStyle: (gras ? "bold" : "normal") as "bold" | "normal" } },
  ];
  if (tva > 0) {
    foot.push(ligneTotal("TOTAL HT", totalHT));
    foot.push(ligneTotal(`TVA (${Math.round((facture.tauxTva ?? 0) * 100)} %)`, tva));
  }
  foot.push(ligneTotal("TOTAL GÉNÉRAL", ttc, true));

  autoTable(doc, {
    startY: 125.3,                       // position exacte du tableau du Word
    head: [COLS.map((c) => c.titre)],
    body,
    foot,
    showFoot: "lastPage",
    showHead: "everyPage",
    margin: { left: TABLE_X, right: PAGE.w - (TABLE_X + 169.8), top: ZONE.haut, bottom: PAGE.h - ZONE.bas },
    tableWidth: 169.8,
    theme: "grid",                       // tableau noir et blanc, comme le Word
    styles: {
      font: "helvetica", fontSize: TAILLE, textColor: 0, lineColor: 0, lineWidth: 0.25,
      cellPadding: { top: 2.2, bottom: 2.2, left: 1.8, right: 1.8 },
      valign: "middle", overflow: "linebreak", minCellHeight: 8.9,
    },
    headStyles: { fillColor: 255, textColor: 0, fontStyle: "bold", halign: "center", minCellHeight: 14.8 },
    footStyles: { fillColor: 255, textColor: 0, minCellHeight: 9 },
    bodyStyles: { fillColor: 255 },
    columnStyles: Object.fromEntries(COLS.map((c, i) => [i, { cellWidth: c.w, halign: c.align }])),
    willDrawPage: (data: { pageNumber: number }) => { if (data.pageNumber > 1) fond(); }, // fond sur les pages suivantes, AVANT le tableau
  });

  // Bloc « Coût et règlement » + signature : jamais coupé
  let y = (doc as any).lastAutoTable.finalY + 10;
  const lettres = `${enLettres(ttc)} (${fmt(ttc)}) francs CFA${tva > 0 ? " TTC" : ""}.`;
  const lignesLettres = doc.splitTextToSize(lettres, 165);
  const hauteurBloc = 12 + lignesLettres.length * 5 + 12 + 8; // jusqu'à « Le Directeur Général »
  if (y + hauteurBloc > ZONE.bas) { doc.addPage(); fond(); y = ZONE.haut + 5; }

  doc.setFont("helvetica", "normal");
  doc.text("Coût et règlement :", 17.5, y);
  doc.line(17.5, y + 1, 17.5 + doc.getTextWidth("Coût et règlement :"), y + 1);
  doc.text("Le montant est arrêté à :", 17.5, y + 6);
  doc.setFont("helvetica", "bold");
  doc.text(lignesLettres, 17.5, y + 12);

  y += 12 + lignesLettres.length * 5 + 12;
  doc.setFont("helvetica", "normal");
  doc.text(`Fait à Thiès le ${facture.date}`, 185, y, { align: "right" });
  doc.setFont("helvetica", "bold");
  const dg = "Le Directeur Général";
  doc.text(dg, 185, y + 6, { align: "right" });
  doc.line(185 - doc.getTextWidth(dg), y + 7.2, 185, y + 7.2);

  // Pagination
  const n = doc.getNumberOfPages();
  if (n > 1) {
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
      doc.text(`Page ${i} / ${n}`, 195, 265, { align: "right" });
    }
  }
  return doc;
}
