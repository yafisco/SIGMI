-- Aligner la colonne civilité des clients sur le nom utilisé par le code (civilite, sans accent)
-- La migration 20241201 avait créé la colonne "civilité" (avec accent),
-- ce qui fait échouer les insert/update qui envoient "civilite".

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'civilité'
  ) THEN
    ALTER TABLE clients RENAME COLUMN "civilité" TO civilite;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'civilite'
  ) THEN
    ALTER TABLE clients ADD COLUMN civilite VARCHAR(10);
  END IF;
END $$;
