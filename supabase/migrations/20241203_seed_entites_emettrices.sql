-- Insérer les entités émettrices par défaut
-- Madina Infotech (entité par défaut)
INSERT INTO entites_emettrices (nom, prefixe, fond_image, rc, ninea, marges, colonnes_pdf, libelle_total, est_defaut)
VALUES (
  'Madina Infotech',
  'MI',
  'factures/fond_facture_madina_infotech.jpeg',
  'SN/THS2011B1643',
  '44249332F2',
  '{"haut": 55, "bas": 40, "cotes": 15}',
  '["Désignation", "Quantité", "Prix unitaire", "Prix total"]',
  'TOTAL HT',
  true
) ON CONFLICT (nom) DO NOTHING;

-- GROUP MI
INSERT INTO entites_emettrices (nom, prefixe, fond_image, rc, ninea, marges, colonnes_pdf, libelle_total, est_defaut)
VALUES (
  'GROUP MI',
  'GMI',
  'factures/fond_facture_groupmi.png',
  'SN DKR 2026-B-16607',
  '013042817 2V2',
  '{"haut": 50, "bas": 35, "cotes": 15}',
  '["N°", "Désignation", "Dimensions", "Quantité", "Prix unitaire (F CFA)", "Montant (F CFA)"]',
  'TOTAL GÉNÉRAL',
  false
) ON CONFLICT (nom) DO NOTHING;
