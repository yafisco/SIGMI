-- Mettre à jour les politiques RLS pour utiliser la table acces_poles

-- Facturation : L'utilisateur peut voir/modifier seulement ses pôles autorisés
DROP POLICY IF EXISTS "Users can view ventes";
DROP POLICY IF EXISTS "Users can insert ventes";
DROP POLICY IF EXISTS "Users can update ventes";
DROP POLICY IF EXISTS "Users can delete ventes";

CREATE POLICY "Users can view own pole ventes"
  ON ventes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = ventes.pole
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('direction_generale', 'finance_comptabilite')
    )
  );

CREATE POLICY "Users can insert ventes with access"
  ON ventes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = ventes.pole
      AND acces_poles.peut_facturer = true
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );

CREATE POLICY "Users can update ventes with access"
  ON ventes FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = ventes.pole
      AND acces_poles.peut_facturer = true
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );

CREATE POLICY "Users can delete ventes with access"
  ON ventes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_pole.pole_id = ventes.pole
      AND acces_pole.peut_facturer = true
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );

-- Comptable : peut voir toutes les factures mais ne peut pas facturer
CREATE POLICY "Accountant can view all ventes"
  ON ventes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'finance_comptabilite'
    )
  );

-- Devis : mêmes politiques que facturation
DROP POLICY IF EXISTS "Users can view devis";
DROP POLICY IF EXISTS "Users can insert devis";
DROP POLICY IF EXISTS "Users can update devis";
DROP POLICY IF EXISTS "Users can delete devis";

CREATE POLICY "Users can view own pole devis"
  ON devis FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = devis.pole
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('direction_generale', 'finance_comptabilite')
    )
  );

CREATE POLICY "Users can insert devis with access"
  ON devis FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = devis.pole
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );

CREATE POLICY "Users can update devis with access"
  ON devis FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_poles.pole_id = devis.pole
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );

CREATE POLICY "Users can delete devis with access"
  ON devis FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM acces_poles
      WHERE acces_poles.user_id = auth.uid()
      AND acces_pole.pole_id = devis.pole
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'direction_generale'
    )
  );
