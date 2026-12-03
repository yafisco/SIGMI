-- Rendre prix_unitaire nullable dans la table produits
-- Certains produits/prestations peuvent ne pas avoir de prix fixe

-- Supprimer la contrainte NOT NULL
ALTER TABLE produits ALTER COLUMN prix_unitaire DROP NOT NULL;

-- Ajouter une valeur par défaut de 0 pour les produits existants sans prix
UPDATE produits SET prix_unitaire = 0 WHERE prix_unitaire IS NULL;

-- Commentaire
COMMENT ON COLUMN produits.prix_unitaire IS 'Prix unitaire en FCFA (peut être NULL pour les prestations sur devis)';
