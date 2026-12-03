-- Créer la table bons_livraison pour les bordereaux de livraison
CREATE TABLE IF NOT EXISTS bons_livraison (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero TEXT UNIQUE NOT NULL,
  entite_emettrice_id UUID REFERENCES entites_emettrices(id) ON DELETE SET NULL,
  statut VARCHAR(20) NOT NULL DEFAULT 'brouillon',
  date_livraison TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  adresse_livraison TEXT,
  contact_livraison TEXT,
  facture_id UUID REFERENCES ventes(id) ON DELETE SET NULL,
  devis_id UUID REFERENCES devis(id) ON DELETE SET NULL,
  ref_bon_commande_client TEXT,
  livreur TEXT,
  mode_livraison VARCHAR(50) DEFAULT 'sur site',
  observations TEXT,
  notes_internes TEXT,
  bl_signe_url TEXT,
  signe_par TEXT,
  date_signature TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Contrainte check pour le statut
ALTER TABLE bons_livraison ADD CONSTRAINT check_statut_bl CHECK (
  statut IN ('brouillon', 'valide', 'en_cours_livraison', 'livre', 'livre_partiellement', 'annule')
);

-- Contrainte check pour le mode de livraison
ALTER TABLE bons_livraison ADD CONSTRAINT check_mode_livraison CHECK (
  mode_livraison IN ('sur site', 'retrait_magasin', 'transporteur')
);

-- Commentaires
COMMENT ON TABLE bons_livraison IS 'Bordereaux de livraison';
COMMENT ON COLUMN bons_livraison.numero IS 'Numero du BL au format PREFIXE-BL-AAAA-0001';
COMMENT ON COLUMN bons_livraison.entite_emettrice_id IS 'ID de l''entité émettrice (Madina Infotech ou GROUP MI)';
COMMENT ON COLUMN bons_livraison.statut IS 'Statut : brouillon, valide, en_cours_livraison, livre, livre_partiellement, annule';
COMMENT ON COLUMN bons_livraison.date_livraison IS 'Date de livraison';
COMMENT ON COLUMN bons_livraison.adresse_livraison IS 'Adresse de livraison';
COMMENT ON COLUMN bons_livraison.contact_livraison IS 'Contact de livraison';
COMMENT ON COLUMN bons_livraison.facture_id IS 'Référence à la facture associée (optionnel)';
COMMENT ON COLUMN bons_livraison.devis_id IS 'Référence au devis associé (optionnel)';
COMMENT ON COLUMN bons_livraison.ref_bon_commande_client IS 'Référence du bon de commande client';
COMMENT ON COLUMN bons_livraison.livreur IS 'Nom du livreur';
COMMENT ON COLUMN bons_livraison.mode_livraison IS 'Mode de livraison : sur site, retrait_magasin, transporteur';
COMMENT ON COLUMN bons_livraison.bl_signe_url IS 'URL du scan du BL signé par le client';
COMMENT ON COLUMN bons_livraison.signe_par IS 'Nom de la personne qui a signé';
COMMENT ON COLUMN bons_livraison.date_signature IS 'Date de la signature';

-- Trigger pour updated_at
CREATE TRIGGER update_bons_livraison_updated_at
  BEFORE UPDATE ON bons_livraison
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE bons_livraison ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs authentifiés peuvent voir les BL"
  ON bons_livraison FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Les utilisateurs autorisés peuvent créer des BL"
  ON bons_livraison FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole')
    )
  );

CREATE POLICY "Les utilisateurs autorisés peuvent modifier des BL"
  ON bons_livraison FOR UPDATE
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole')
    )
  );

CREATE POLICY "Seuls les admins peuvent supprimer des BL"
  ON bons_livraison FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
