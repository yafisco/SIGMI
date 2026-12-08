-- Créer le bucket Storage pour les templates PDF (factures, devis, etc.)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'templates',
  'templates',
  true,
  10485760,
  ARRAY['image/png', 'image/jpeg', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

-- Lecture publique pour les templates (utilisés dans la génération PDF)
DROP POLICY IF EXISTS "Public read templates" ON storage.objects;
CREATE POLICY "Public read templates"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'templates');

-- Upload/Update/Suppression réservés aux administrateurs
DROP POLICY IF EXISTS "Admin manage templates" ON storage.objects;
CREATE POLICY "Admin manage templates"
  ON storage.objects FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale')
    )
  );
