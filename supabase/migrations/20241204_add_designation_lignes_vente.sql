-- Ajouter la colonne designation à lignes_vente
-- Cette colonne permet de stocker la désignation pour les prestations
-- ou de copier la désignation du produit pour l'affichage

ALTER TABLE lignes_vente 
ADD COLUMN IF NOT EXISTS designation TEXT;

-- Mettre à jour les lignes existantes avec la désignation du produit
UPDATE lignes_vente lv
SET designation = p.designation
FROM produits p
WHERE lv.produit_id = p.id
AND lv.designation IS NULL;

COMMENT ON COLUMN lignes_vente.designation IS 'Désignation de l''article (produit ou prestation)';
