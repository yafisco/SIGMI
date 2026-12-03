-- Ajouter la colonne dimensions à la table lignes_vente
-- Utilisé pour GROUP MI qui a une colonne Dimensions dans le PDF

ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS dimensions TEXT;

COMMENT ON COLUMN lignes_vente.dimensions IS 'Dimensions du produit (ex: 3 m x 2 m, 25 m²) - utilisé uniquement pour GROUP MI';
