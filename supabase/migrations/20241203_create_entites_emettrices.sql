-- Créer la table entites_emettrices pour la configuration des entités juridiques
CREATE TABLE IF NOT EXISTS entites_emettrices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom VARCHAR(100) NOT NULL UNIQUE,
  prefixe VARCHAR(10) NOT NULL UNIQUE,
  fond_image VARCHAR(255), -- Chemin vers l'image de fond dans Supabase Storage
  rc VARCHAR(50) NOT NULL,
  ninea VARCHAR(50) NOT NULL,
  marges JSONB NOT NULL DEFAULT '{"haut": 55, "bas": 40, "cotes": 15}', -- en mm
  colonnes_pdf JSONB NOT NULL DEFAULT '["Désignation", "Quantité", "Prix unitaire", "Prix total"]',
  libelle_total VARCHAR(50) NOT NULL DEFAULT 'TOTAL HT',
  est_defaut BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Commentaires
COMMENT ON TABLE entites_emettrices IS 'Configuration des entités juridiques émettrices de factures (Madina Infotech, GROUP MI, etc.)';
COMMENT ON COLUMN entites_emettrices.nom IS 'Nom de l''entité (ex: Madina Infotech, GROUP MI)';
COMMENT ON COLUMN entites_emettrices.prefixe IS 'Préfixe pour la numérotation (ex: MI, GMI)';
COMMENT ON COLUMN entites_emettrices.fond_image IS 'Chemin de l''image de fond pour le PDF dans Supabase Storage';
COMMENT ON COLUMN entites_emettrices.rc IS 'Registre de commerce';
COMMENT ON COLUMN entites_emettrices.ninea IS 'Numéro d''identification nationale des entreprises et associations';
COMMENT ON COLUMN entites_emettrices.marges IS 'Marges de la zone de contenu en mm (haut, bas, cotes)';
COMMENT ON COLUMN entites_emettrices.colonnes_pdf IS 'Liste des colonnes du tableau PDF';
COMMENT ON COLUMN entites_emettrices.libelle_total IS 'Libellé du total dans le PDF (ex: TOTAL HT, TOTAL GÉNÉRAL)';
COMMENT ON COLUMN entites_emettrices.est_defaut IS 'Entité par défaut pour les nouvelles factures';

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_entites_emettrices_updated_at
  BEFORE UPDATE ON entites_emettrices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE entites_emettrices ENABLE ROW LEVEL SECURITY;

-- Politiques RLS
CREATE POLICY "Les utilisateurs authentifiés peuvent voir les entités"
  ON entites_emettrices FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Seuls les admins peuvent créer des entités"
  ON entites_emettrices FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );

CREATE POLICY "Seuls les admins peuvent modifier des entités"
  ON entites_emettrices FOR UPDATE
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );

CREATE POLICY "Seuls les admins peuvent supprimer des entités"
  ON entites_emettrices FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );
