-- Corriger les RLS sur la table produits pour permettre la lecture et modification
-- Les politiques actuelles bloquent probablement la lecture pour les utilisateurs authentifiés

-- Lecture : tous les utilisateurs authentifiés peuvent lire les produits
DROP POLICY IF EXISTS "produits_lecture" ON public.produits;
CREATE POLICY "produits_lecture"
  ON public.produits FOR SELECT
  TO authenticated
  USING (true);

-- Insertion : utilisateurs autorisés (admin, direction_generale, commercial, back_office, responsable_pole)
DROP POLICY IF EXISTS "produits_creation" ON public.produits;
CREATE POLICY "produits_creation"
  ON public.produits FOR INSERT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'back_office', 'responsable_pole')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'back_office', 'responsable_pole')
    )
  );

-- Modification : mêmes rôles que la création
DROP POLICY IF EXISTS "produits_modification" ON public.produits;
CREATE POLICY "produits_modification"
  ON public.produits FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'back_office', 'responsable_pole')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'back_office', 'responsable_pole')
    )
  );

-- Suppression : uniquement admin et direction_generale
DROP POLICY IF EXISTS "produits_suppression" ON public.produits;
CREATE POLICY "produits_suppression"
  ON public.produits FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );
