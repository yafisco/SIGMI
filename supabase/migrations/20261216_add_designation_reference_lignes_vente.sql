-- Ajouter les colonnes reference et designation pour stocker les copies lors de la création de facture
-- Cela permet d'afficher les données correctes même si le produit est modifié ultérieurement

ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS reference TEXT;
ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS designation TEXT;

-- Commentaire explicatif
COMMENT ON COLUMN lignes_vente.reference IS 'Référence du produit copiée lors de la création de la facture (snapshot)';
COMMENT ON COLUMN lignes_vente.designation IS 'Désignation du produit copiée lors de la création de la facture (snapshot)';
