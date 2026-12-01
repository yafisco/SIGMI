-- Créer la table acces_poles pour gérer les droits par pôle
CREATE TABLE IF NOT EXISTS acces_poles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pole_id VARCHAR(50) NOT NULL,
  peut_facturer BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, pole_id)
);

-- Ajouter un commentaire pour documenter la table
COMMENT ON TABLE acces_poles IS 'Gestion des accès par pôle : chaque utilisateur peut être limité à certains pôles et avoir ou non le droit de facturer';
COMMENT ON COLUMN acces_poles.peut_facturer IS 'Indique si l''utilisateur peut créer des factures pour ce pôle (false pour le comptable)';

-- Créer des politiques RLS pour acces_poles
ALTER TABLE acces_poles ENABLE ROW LEVEL SECURITY;

-- Les administrateurs peuvent voir et modifier tous les accès
CREATE POLICY "Admins can view all acces_poles"
  ON acces_poles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert acces_poles"
  ON acces_poles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update acces_poles"
  ON acces_poles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete acces_poles"
  ON acces_poles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Les utilisateurs peuvent voir leurs propres accès
CREATE POLICY "Users can view own acces_poles"
  ON acces_poles FOR SELECT
  USING (user_id = auth.uid());
