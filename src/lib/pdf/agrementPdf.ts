// lib/pdf/agrementPdf.ts — Demande d'agrément GROUP MI, jumelle du Word « Template_GMI.docx »
//
// Fond : public/templates/template_vierge.png = en-tête (logo, pôles, trait bleu) + pied de page
// du Word. Le code n'écrit RIEN dans l'en-tête ni dans le pied de page : il écrit seulement le corps
// de la lettre, aux positions mesurées dans le Word.
import { jsPDF } from "jspdf";
import { DIDACT_GOTHIC_BASE64 } from "./didactGothicFont";

// ---------- 1. Mesures du Word (en mm) ----------
const PAGE = { w: 210, h: 297 };
const MARGE_GAUCHE = 15;            // Word : marge gauche 851 twips
const MARGE_DROITE = 185;           // Word : marge droite 1417 twips -> 210 - 25
const LARGEUR = MARGE_DROITE - MARGE_GAUCHE;
const Y_DESTINATAIRE = 61;          // ligne « A……… » (base du texte)
const Y_REF = 76.5;                 // ligne « Réf. : »
const Y_OBJET = 82.4;               // ligne « Objet : »
const Y_CORPS = 95;                 // début du texte de la lettre
const Y_HAUT_SUITE = 61;            // début du texte sur les pages 2, 3…
const Y_BAS = 258;                  // limite basse du texte (au-dessus du pied de page)
const TAILLE = 11;                  // Word : 11 pt
const INTERLIGNE = 5.4;             // mm entre deux lignes (11 pt, interligne simple du Word)
const ESPACE_PARAGRAPHE = 2.5;      // mm entre deux paragraphes
const POLICE = "DidactGothic";

// ---------- 2. Données ----------
export interface AgrementPdfData {
  reference: string;                // ex. "AGR-2026-001"
  destinataire: string[];           // ex. ["Monsieur le Directeur Général", "de l'ARTP", "Dakar"]
  objet: string;                    // ex. "Demande d'agrément pour ..."
  date: string;                     // déjà formatée : "11/12/2026" ou "11 décembre 2026"
  formuleAppel: string;             // ex. "Monsieur le Directeur Général,"
  paragraphes: string[];            // le corps, un élément par paragraphe (lignes "• ..." acceptées)
  formulePolitesse: string;         // ex. "Je vous prie d'agréer, Monsieur le Directeur Général, ..."
  signataire?: { titre?: string; nom?: string }; // titre par défaut : "Le Directeur Général"
}

// Refuse un texte encore plein de champs à compléter du modèle ([Prénom NOM], [préciser...]).
function verifierTexteFinal(d: AgrementPdfData) {
  const tout = [d.reference, d.objet, d.formuleAppel, d.formulePolitesse, ...d.destinataire, ...d.paragraphes].join("\n");
  const trou = tout.match(/\[[^\]]+\]/);
  if (trou) throw new Error(`Lettre non finalisée : le champ ${trou[0]} n'a pas été remplacé.`);
  if (!d.reference.trim() || !d.objet.trim() || d.paragraphes.length === 0)
    throw new Error("Lettre incomplète : référence, objet et corps sont obligatoires.");
}

// ---------- 3. Génération ----------
/** @param fondDataUrl  template_vierge.png en dataURL */
export function genererAgrementPdf(d: AgrementPdfData, fondDataUrl: string): jsPDF {
  verifierTexteFinal(d);

  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  doc.addFileToVFS("DidactGothic.ttf", DIDACT_GOTHIC_BASE64);
  doc.addFont("DidactGothic.ttf", POLICE, "normal");
  doc.setFont(POLICE, "normal").setFontSize(TAILLE).setTextColor(0);

  const fond = () => doc.addImage(fondDataUrl, "PNG", 0, 0, PAGE.w, PAGE.h, "fond", "FAST");

  // Gras du Word : la police n'a pas de graisse grasse, on épaissit le trait (rendu identique à l'œil)
  const ecrire = (texte: string | string[], x: number, y: number,
                  opts: { gras?: boolean; align?: "left" | "right" | "center"; maxWidth?: number } = {}) => {
    doc.setLineWidth(opts.gras ? 0.22 : 0);
    doc.text(texte, x, y, {
      align: opts.align ?? "left",
      maxWidth: opts.maxWidth,
      renderingMode: opts.gras ? "fillThenStroke" : "fill",
    });
  };
  // Justification manuelle d'une ligne (comme le Word) : l'espace restant est réparti entre les mots
  const ecrireJustifie = (ligne: string, x: number, y: number, largeur: number) => {
    const mots = ligne.trim().split(/\s+/);
    if (mots.length < 2) { ecrire(ligne, x, y); return; }
    const largeurMots = mots.reduce((s, m) => s + doc.getTextWidth(m), 0);
    const espace = (largeur - largeurMots) / (mots.length - 1);
    let cx = x;
    mots.forEach((m) => { ecrire(m, cx, y); cx += doc.getTextWidth(m) + espace; });
  };
  const souligner = (x0: number, x1: number, y: number) => {
    doc.setLineWidth(0.25).line(x0, y + 1, x1, y + 1);
  };

  // ----- Page 1 -----
  fond();

  // « A ……… » : destinataire aligné à droite, en gras (comme le Word)
  d.destinataire.forEach((ligne, i) =>
    ecrire(i === 0 ? `A ${ligne}` : ligne, MARGE_DROITE, Y_DESTINATAIRE + i * INTERLIGNE, { gras: true, align: "right" }));
  const decalage = Math.max(0, d.destinataire.length - 2) * INTERLIGNE; // si le destinataire est long, on décale

  // « Réf. : » en gras
  ecrire("Réf. : ", MARGE_GAUCHE, Y_REF + decalage, { gras: true });
  ecrire(d.reference, MARGE_GAUCHE + doc.getTextWidth("Réf. : ") + 0.5, Y_REF + decalage);

  // « Objet : » en gras souligné, puis l'objet (en gras, sur plusieurs lignes si besoin)
  const yObjet = Y_OBJET + decalage;
  const libObjet = "Objet : ";
  const wLib = doc.getTextWidth(libObjet);
  ecrire(libObjet, MARGE_GAUCHE, yObjet, { gras: true });
  souligner(MARGE_GAUCHE, MARGE_GAUCHE + wLib - 1, yObjet);
  const lignesObjet: string[] = doc.splitTextToSize(d.objet, LARGEUR - wLib);
  lignesObjet.forEach((l, i) => ecrire(l, MARGE_GAUCHE + wLib, yObjet + i * INTERLIGNE, { gras: true }));

  // ----- Corps avec saut de page automatique -----
  let y = Math.max(Y_CORPS + decalage, yObjet + lignesObjet.length * INTERLIGNE + 8);
  const nouvellePageSiBesoin = (hauteur: number) => {
    if (y + hauteur > Y_BAS) { doc.addPage(); fond(); doc.setFont(POLICE, "normal").setFontSize(TAILLE); y = Y_HAUT_SUITE; }
  };

  let precedentEtaitPuce = false;
  const paragraphe = (texte: string, justifie = true) => {
    const puce = /^\s*[•\-–]\s+/.test(texte);
    if (precedentEtaitPuce && !puce) y += ESPACE_PARAGRAPHE; // espace après la fin d'une liste
    precedentEtaitPuce = puce;
    const retrait = puce ? 6 : 0;
    const contenu = puce ? texte.replace(/^\s*[•\-–]\s+/, "") : texte;
    const lignes: string[] = doc.splitTextToSize(contenu, LARGEUR - retrait);
    lignes.forEach((ligne, i) => {
      nouvellePageSiBesoin(INTERLIGNE);
      if (puce && i === 0) ecrire("•", MARGE_GAUCHE + 1.5, y);
      const derniere = i === lignes.length - 1;
      // Justifié comme le Word, sauf la dernière ligne du paragraphe (alignée à gauche)
      if (justifie && !derniere) ecrireJustifie(ligne, MARGE_GAUCHE + retrait, y, LARGEUR - retrait);
      else ecrire(ligne, MARGE_GAUCHE + retrait, y);
      y += INTERLIGNE;
    });
    y += puce ? 0.5 : ESPACE_PARAGRAPHE;
  };

  paragraphe(d.formuleAppel, false);
  d.paragraphes.forEach((p) => paragraphe(p));
  y += 1;
  paragraphe(d.formulePolitesse);

  // ----- « Fait à Thiès le … » + signature, à droite, jamais coupés -----
  const titre = d.signataire?.titre ?? "Le Directeur Général";
  // « Fait à » + titre + espace vide pour la signature et le cachet (18 mm).
  // L'espace de signature peut descendre jusqu'au pied de page (266 mm), le texte non.
  const Y_LIMITE_SIGNATURE = 266;
  const besoin = INTERLIGNE + 0.5 + 18 + (d.signataire?.nom ? INTERLIGNE : 0);
  y += 4;
  if (y + besoin > Y_LIMITE_SIGNATURE) { doc.addPage(); fond(); doc.setFont(POLICE, "normal").setFontSize(TAILLE); y = Y_HAUT_SUITE; }
  ecrire(`Fait à Thiès le ${d.date}`, MARGE_DROITE, y, { align: "right" });
  y += INTERLIGNE + 0.5;
  ecrire(titre, MARGE_DROITE, y, { gras: true, align: "right" });
  souligner(MARGE_DROITE - doc.getTextWidth(titre), MARGE_DROITE, y);
  if (d.signataire?.nom) {
    ecrire(d.signataire.nom, MARGE_DROITE, y + 20, { align: "right" }); // espace pour signature et cachet
  }

  // ----- Pagination (seulement s'il y a plusieurs pages) -----
  const n = doc.getNumberOfPages();
  if (n > 1) {
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont(POLICE, "normal").setFontSize(8).setTextColor(110);
      doc.setLineWidth(0);
      doc.text(`${i} / ${n}`, MARGE_DROITE, 264, { align: "right" });
    }
  }
  return doc;
}
