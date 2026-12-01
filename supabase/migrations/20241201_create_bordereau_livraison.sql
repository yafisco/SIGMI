-- Créer la table bordereau_livraison (BL)
CREATE TABLE IF NOT EXISTS bordereau_livraison (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero VARCHAR(50) UNIQUE NOT NULL,
  devis_id UUID REFERENCES devis(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  pole VARCHAR(50),
  date_livraison TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  date_signature TIMESTAMP WITH TIME ZONE,
  statut VARCHAR(50) DEFAULT 'en attente',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ajouter des contraintes de statut
ALTER TABLE bordereau_livraison ADD CONSTRAINT check_statut_bl CHECK (statut IN ('en attente', 'livré', 'signé', 'annulé'));

-- Commentaires
COMMENT ON TABLE bordereau_livraison IS 'Bordereau de Livraison (BL) - généré à partir d''un devis accepté';
COMMENT ON COLUMN bordereau_livraison.numero IS 'Numéro du BL au format BL-AAAA-00001';
COMMENT ON COLUMN bordereau_livraison.devis_id IS 'Devis d''origine';
COMMENT ON COLUMN bordereau_livraison.statut IS 'Statut : en attente, livré, signé, annulé';

-- Trigger pour updated_at
CREATE TRIGGER update_bl_updated_at
  BEFORE UPDATE ON bordereau_livraison
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Lignes de BL
CREATE TABLE IF NOT EXISTS lignes_bl (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bl_id UUID REFERENCES bordereau_livraison(id) ON DELETE CASCADE,
  produit_id UUID REFERENCES produits(id) ON DELETE SET NULL,
  designation TEXT NOT NULL,
  quantite INTEGER NOT NULL,
  quantite_livree INTEGER DEFAULT 0,
  prix_unitaire INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE lignes_bl IS 'Lignes du bordereau de livraison';
COMMENT ON COLUMN lignes_bl.quantite_livree IS 'Quantité effectivement livrée (peut être inférieure à la quantité commandée)';

-- RLS pour bordereau_livraison
ALTER TABLE bordereau_livraison ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own BL"
  ON bordereau_livraison FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole')
    )
  );

CREATE POLICY "Users can insert BL"
  ON bordereau_livraison FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole')
    )
  );

CREATE POLICY "Users can update BL"
  ON bordereau_livraison FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole')
    )
  );

-- RLS pour lignes_bl
ALTER TABLE lignes_bl ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view lignes_bl"
  ON lignes_bl FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bordereau_livraison
      JOIN profiles ON profiles.id = auth.uid()
      WHERE bordereau_livraison.id = lignes_bl.bl_id
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole')
    )
  );

CREATE POLICY "Users can insert lignes_bl"
  ON lignes_bl FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bordereau_livraison
      JOIN profiles ON profiles.id = auth.uid()
      WHERE bordereau_livraison.id = lignes_bl.bl_id
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole')
    )
  );
