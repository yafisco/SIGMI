-- Mettre à jour l'enum statut de la table ventes pour inclure les nouveaux statuts
-- Cette migration est rétrocompatible : les factures existantes seront mappées

-- D'abord, supprimer la contrainte de défaut sur statut
ALTER TABLE ventes ALTER COLUMN statut DROP DEFAULT;

-- D'abord, créer un type enum temporaire
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vente_statut_new') THEN
    CREATE TYPE vente_statut_new AS ENUM ('brouillon', 'emise', 'partiellement_payee', 'payee', 'en_retard', 'annulee');
  END IF;
END $$;

-- Mettre à jour la colonne statut pour utiliser le nouveau type
ALTER TABLE ventes ALTER COLUMN statut TYPE vente_statut_new USING 
  CASE 
    WHEN statut = 'brouillon' THEN 'brouillon'::vente_statut_new
    WHEN statut = 'émise' THEN 'emise'::vente_statut_new
    WHEN statut = 'en cours de paiement' THEN 'partiellement_payee'::vente_statut_new
    WHEN statut = 'payée' THEN 'payee'::vente_statut_new
    WHEN statut = 'impayée' THEN 'en_retard'::vente_statut_new
    ELSE 'brouillon'::vente_statut_new
  END;

-- Supprimer l'ancien type enum
DROP TYPE IF EXISTS vente_statut;

-- Renommer le nouveau type
ALTER TYPE vente_statut_new RENAME TO vente_statut;

-- Recréer la contrainte check
ALTER TABLE ventes DROP CONSTRAINT IF EXISTS check_statut;
ALTER TABLE ventes ADD CONSTRAINT check_statut CHECK (statut IN ('brouillon', 'emise', 'partiellement_payee', 'payee', 'en_retard', 'annulee'));

-- Remettre la contrainte de défaut
ALTER TABLE ventes ALTER COLUMN statut SET DEFAULT 'brouillon';

-- Commentaire
COMMENT ON COLUMN ventes.statut IS 'Statut de la facture : brouillon, emise, partiellement_payee, payee, en_retard, annulee';
