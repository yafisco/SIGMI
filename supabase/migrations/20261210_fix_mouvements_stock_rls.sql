-- Corriger les politiques RLS pour mouvements_stock
-- Ajouter le rôle 'admin' et 'admin_stock' pour permettre l'insertion

DROP POLICY IF EXISTS "Users can view mouvements_stock" ON mouvements_stock;
CREATE POLICY "Users can view mouvements_stock"
  ON mouvements_stock FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole', 'back_office')
    )
  );

DROP POLICY IF EXISTS "Users can insert mouvements_stock" ON mouvements_stock;
CREATE POLICY "Users can insert mouvements_stock"
  ON mouvements_stock FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole', 'back_office')
    )
  );

DROP POLICY IF EXISTS "Users can update mouvements_stock" ON mouvements_stock;
CREATE POLICY "Users can update mouvements_stock"
  ON mouvements_stock FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole', 'back_office')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole', 'back_office')
    )
  );

DROP POLICY IF EXISTS "Users can delete mouvements_stock" ON mouvements_stock;
CREATE POLICY "Users can delete mouvements_stock"
  ON mouvements_stock FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );
