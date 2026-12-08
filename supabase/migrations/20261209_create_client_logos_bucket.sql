-- Créer le bucket Storage pour les logos clients et ses politiques RLS
-- Le code upload dans le bucket 'client-logos' (clients/create et clients/[id]/edit)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'client-logos',
  'client-logos',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Lecture publique (les logos sont affichés sur les fiches clients et PDFs)
DROP POLICY IF EXISTS "Public read client logos" ON storage.objects;
CREATE POLICY "Public read client logos"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'client-logos');

-- Upload / modification / suppression réservés aux utilisateurs authentifiés
DROP POLICY IF EXISTS "Authenticated upload client logos" ON storage.objects;
CREATE POLICY "Authenticated upload client logos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'client-logos');

DROP POLICY IF EXISTS "Authenticated update client logos" ON storage.objects;
CREATE POLICY "Authenticated update client logos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'client-logos');

DROP POLICY IF EXISTS "Authenticated delete client logos" ON storage.objects;
CREATE POLICY "Authenticated delete client logos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'client-logos');
