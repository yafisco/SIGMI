// Constantes de layout pour les exports PDF de listes
// Centralisation des positions pour éviter le code en dur dans chaque export

export const LAYOUT_LISTE = {
  // Layout pour format paysage (A4 landscape: 297 x 210 mm)
  paysage: {
    titre: {
      y: 70,
      fontSize: 14,
      font: 'helvetica',
      style: 'bold',
      color: { r: 47, g: 59, b: 76 }, // #2F3B4C
      align: 'center',
    },
    ligneInfo: {
      y: 80,
      fontSize: 9,
    },
    tableau: {
      startY: 88,
    },
    pageSuivante: {
      startY: 55,
    },
  },

  // Layout pour format portrait (A4 portrait: 210 x 297 mm)
  portrait: {
    titre: {
      y: 75,
      fontSize: 14,
      font: 'helvetica',
      style: 'bold',
      color: { r: 47, g: 59, b: 76 }, // #2F3B4C
      align: 'center',
    },
    ligneInfo: {
      y: 85,
      fontSize: 9,
    },
    tableau: {
      startY: 92,
    },
    pageSuivante: {
      startY: 55,
    },
  },
};

// Fonction utilitaire pour ajouter le titre centré avec le layout standard
export function ajouterTitreListe(
  doc: any,
  titre: string,
  orientation: 'paysage' | 'portrait' = 'paysage'
): void {
  const layout = orientation === 'paysage' ? LAYOUT_LISTE.paysage : LAYOUT_LISTE.portrait;
  const { titre: titreLayout } = layout;

  doc.setFontSize(titreLayout.fontSize);
  doc.setFont(titreLayout.font, titreLayout.style);
  doc.setTextColor(titreLayout.color.r, titreLayout.color.g, titreLayout.color.b);

  const centerX = orientation === 'paysage' ? 148.5 : 105; // Centre de la page
  doc.text(titre, centerX, titreLayout.y, { align: titreLayout.align });
}

// Fonction utilitaire pour ajouter la ligne Date / Total
export function ajouterLigneInfo(
  doc: any,
  texte: string,
  orientation: 'paysage' | 'portrait' = 'paysage'
): void {
  const layout = orientation === 'paysage' ? LAYOUT_LISTE.paysage : LAYOUT_LISTE.portrait;
  const { ligneInfo } = layout;

  doc.setFontSize(ligneInfo.fontSize);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);

  const x = orientation === 'paysage' ? 260 : 190;
  doc.text(texte, x, ligneInfo.y);
}

// Fonction utilitaire pour obtenir le startY du tableau
export function getTableauStartY(
  orientation: 'paysage' | 'portrait' = 'paysage',
  premierePage: boolean = true
): number {
  const layout = orientation === 'paysage' ? LAYOUT_LISTE.paysage : LAYOUT_LISTE.portrait;
  return premierePage ? layout.tableau.startY : layout.pageSuivante.startY;
}
