-- Créer la table paiements pour enregistrer les paiements sur les factures
CREATE TABLE IF NOT EXISTS paiements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vente_id UUID NOT NULL REFERENCES ventes(id) ON DELETE CASCADE,
  montant INTEGER NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  mode VARCHAR(50) NOT NULL,
  reference_transaction VARCHAR(255),
  note TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Contrainte check pour le mode de paiement
ALTER TABLE paiements ADD CONSTRAINT check_mode_paiement CHECK (
  mode IN ('espèces', 'virement', 'chèque', 'Wave', 'Orange Money', 'autre')
);

-- Commentaires
COMMENT ON TABLE paiements IS 'Enregistrement des paiements sur les factures';
COMMENT ON COLUMN paiements.vente_id IS 'ID de la facture associée';
COMMENT ON COLUMN paiements.montant IS 'Montant du paiement en FCFA';
COMMENT ON COLUMN paiements.date IS 'Date du paiement';
COMMENT ON COLUMN paiements.mode IS 'Mode de paiement : espèces, virement, chèque, Wave, Orange Money, autre';
COMMENT ON COLUMN paiements.reference_transaction IS 'Référence de la transaction bancaire ou mobile money';
COMMENT ON COLUMN paiements.note IS 'Note ou commentaire sur le paiement';

-- RLS
ALTER TABLE paiements ENABLE ROW LEVEL SECURITY;

-- Politiques RLS
CREATE POLICY "Les utilisateurs authentifiés peuvent voir les paiements"
  ON paiements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Les utilisateurs autorisés peuvent créer des paiements"
  ON paiements FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'finance_comptabilite')
    )
  );

CREATE POLICY "Seuls les admins peuvent modifier des paiements"
  ON paiements FOR UPDATE
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Seuls les admins peuvent supprimer des paiements"
  ON paiements FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
