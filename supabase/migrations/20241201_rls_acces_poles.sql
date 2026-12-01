-- Mettre à jour les politiques RLS pour utiliser la table acces_poles

-- Ajouter la colonne pole dans la table ventes si elle n'existe pas
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS pole VARCHAR(50);
COMMENT ON COLUMN ventes.pole IS 'Pôle d''activité de la vente (ingénierie informatique, génie civil et BTP, etc.)';

-- Ajouter la colonne pole dans la table devis si elle n'existe pas
ALTER TABLE devis ADD COLUMN IF NOT EXISTS pole VARCHAR(50);
COMMENT ON COLUMN devis.pole IS 'Pôle d''activité du devis (ingénierie informatique, génie civil et BTP, etc.)';

-- Facturation : L'utilisateur peut voir/modifier seulement ses pôles autorisés
DROP POLICY IF EXISTS Users_can_view_ventes ON ventes;
DROP POLICY IF EXISTS Users_can_insert_ventes ON ventes;
DROP POLICY IF EXISTS Users_can_update_ventes ON ventes;
DROP POLICY IF EXISTS Users_can_delete_ventes ON ventes;

CREATE POLICY Users_can_view_own_pole_ventes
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

CREATE POLICY Users_can_insert_ventes_with_access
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

CREATE POLICY Users_can_update_ventes_with_access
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

CREATE POLICY Users_can_delete_ventes_with_access
  ON ventes FOR DELETE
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

-- Comptable : peut voir toutes les factures mais ne peut pas facturer
CREATE POLICY Accountant_can_view_all_ventes
  ON ventes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'finance_comptabilite'
    )
  );

-- Devis : mêmes politiques que facturation
DROP POLICY IF EXISTS Users_can_view_devis ON devis;
DROP POLICY IF EXISTS Users_can_insert_devis ON devis;
DROP POLICY IF EXISTS Users_can_update_devis ON devis;
DROP POLICY IF EXISTS Users_can_delete_devis ON devis;

CREATE POLICY Users_can_view_own_pole_devis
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

CREATE POLICY Users_can_insert_devis_with_access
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

CREATE POLICY Users_can_update_devis_with_access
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

CREATE POLICY Users_can_delete_devis_with_access
  ON devis FOR DELETE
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
