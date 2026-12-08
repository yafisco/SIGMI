-- Table des numéros de série rattachés aux lignes de BL
CREATE TABLE IF NOT EXISTS numeros_serie_bl (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ligne_bl_id UUID NOT NULL REFERENCES lignes_bl(id) ON DELETE CASCADE,
  numero_serie TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE numeros_serie_bl IS 'Numéros de série associés aux lignes de bordereau de livraison';
COMMENT ON COLUMN numeros_serie_bl.ligne_bl_id IS 'Ligne de BL concernée';
COMMENT ON COLUMN numeros_serie_bl.numero_serie IS 'Numéro de série de l''article livré';

CREATE INDEX IF NOT EXISTS idx_numeros_serie_bl_ligne ON numeros_serie_bl(ligne_bl_id);

-- RLS
ALTER TABLE numeros_serie_bl ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Les utilisateurs authentifiés peuvent lire les numeros de serie BL" ON numeros_serie_bl;
CREATE POLICY "Les utilisateurs authentifiés peuvent lire les numeros de serie BL"
  ON numeros_serie_bl FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Les utilisateurs autorisés peuvent gérer les numeros de serie BL" ON numeros_serie_bl;
CREATE POLICY "Les utilisateurs autorisés peuvent gérer les numeros de serie BL"
  ON numeros_serie_bl FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin', 'direction_generale', 'commercial', 'responsable_pole')
    )
  );

-- Corriger la génération du numéro de BL : PREFIXE-BL-AAAA-NNNN
-- (l'ancienne version échouait avec "column reference sequence is ambiguous")
CREATE OR REPLACE FUNCTION generer_numero_bl(p_entite_id uuid, p_annee integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefixe text;
  v_dernier text;
  v_seq integer;
BEGIN
  SELECT prefixe INTO v_prefixe
  FROM entites_emettrices
  WHERE id = p_entite_id;

  IF v_prefixe IS NULL THEN
    RAISE EXCEPTION 'Entité émettrice introuvable';
  END IF;

  SELECT numero INTO v_dernier
  FROM bons_livraison
  WHERE entite_emettrice_id = p_entite_id
    AND numero LIKE v_prefixe || '-BL-' || p_annee || '-%'
  ORDER BY numero DESC
  LIMIT 1;

  IF v_dernier IS NOT NULL THEN
    v_seq := COALESCE(substring(v_dernier from '-(\d+)$')::integer, 0) + 1;
  ELSE
    v_seq := 1;
  END IF;

  RETURN v_prefixe || '-BL-' || p_annee || '-' || lpad(v_seq::text, 4, '0');
END;
$$;
