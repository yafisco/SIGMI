-- Créer la table sequences_factures pour la numérotation continue
CREATE TABLE IF NOT EXISTS sequences_factures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entite_emettrice_id UUID NOT NULL REFERENCES entites_emettrices(id) ON DELETE CASCADE,
  type_document VARCHAR(20) NOT NULL,
  annee INTEGER NOT NULL,
  sequence INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(entite_emettrice_id, type_document, annee)
);

-- Commentaires
COMMENT ON TABLE sequences_factures IS 'Séquences de numérotation pour les factures (une par entité, type et année)';
COMMENT ON COLUMN sequences_factures.sequence IS 'Numéro de séquence actuel';

-- Trigger pour updated_at
CREATE TRIGGER update_sequences_factures_updated_at
  BEFORE UPDATE ON sequences_factures
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE sequences_factures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Seuls les admins peuvent gérer les séquences"
  ON sequences_factures FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
