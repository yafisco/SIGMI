-- Mettre à jour les factures existantes avec les données de produit
-- Ce script remplit les colonnes reference et designation des lignes_vente existantes

UPDATE lignes_vente lv
SET
  reference = p.reference,
  designation = p.designation
FROM produits p
WHERE lv.produit_id = p.id
  AND lv.type_ligne = 'produit'
  AND (lv.reference IS NULL OR lv.designation IS NULL);

-- Vérifier le nombre de lignes mises à jour
-- SELECT COUNT(*) FROM lignes_vente WHERE reference IS NOT NULL OR designation IS NOT NULL;
