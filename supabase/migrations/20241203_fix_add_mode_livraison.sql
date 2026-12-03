-- Ajouter la colonne mode_livraison si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bons_livraison'
    AND column_name = 'mode_livraison'
  ) THEN
    ALTER TABLE bons_livraison ADD COLUMN mode_livraison VARCHAR(50) DEFAULT 'sur site';
    
    ALTER TABLE bons_livraison ADD CONSTRAINT check_mode_livraison CHECK (
      mode_livraison IN ('sur site', 'retrait_magasin', 'transporteur')
    );
    
    COMMENT ON COLUMN bons_livraison.mode_livraison IS 'Mode de livraison : sur site, retrait_magasin, transporteur';
  END IF;
END $$;
