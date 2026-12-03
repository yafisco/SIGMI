-- Créer la table audit_log pour la traçabilité
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(50) NOT NULL, -- create, update, delete, emit, pay, cancel, convert
  old_data JSONB,
  new_data JSONB,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Commentaires
COMMENT ON TABLE audit_log IS 'Journal d''audit pour traçabilité des modifications';
COMMENT ON COLUMN audit_log.table_name IS 'Nom de la table concernée (ventes, paiements, etc.)';
COMMENT ON COLUMN audit_log.record_id IS 'ID de l''enregistrement modifié';
COMMENT ON COLUMN audit_log.action IS 'Type d''action : create, update, delete, emit, pay, cancel, convert';
COMMENT ON COLUMN audit_log.old_data IS 'Données avant modification (JSON)';
COMMENT ON COLUMN audit_log.new_data IS 'Données après modification (JSON)';

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON audit_log(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);

-- RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les admins peuvent voir les logs"
  ON audit_log FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Les actions sont loggées automatiquement"
  ON audit_log FOR INSERT
  TO authenticated
  WITH CHECK (true);
