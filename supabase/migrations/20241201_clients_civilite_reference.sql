-- Ajouter civilité et référence_client dans la table clients
ALTER TABLE clients ADD COLUMN IF NOT EXISTS civilité VARCHAR(10);
ALTER TABLE clients ADD COLUMN IF NOT EXISTS reference_client VARCHAR(50) UNIQUE;

-- Commentaires
COMMENT ON COLUMN clients.civilité IS 'Civilité : M. ou Mme';
COMMENT ON COLUMN clients.reference_client IS 'Référence client auto-générée (ex: CLI-2026-00001)';

-- Ajouter des contraintes de civilité (seulement si n'existe pas déjà)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'check_civilite'
  ) THEN
    ALTER TABLE clients ADD CONSTRAINT check_civilite CHECK (civilité IN ('M.', 'Mme', 'Dr', 'Pr', NULL));
  END IF;
END $$;

-- Créer une fonction pour générer automatiquement la référence client
CREATE OR REPLACE FUNCTION generate_client_reference()
RETURNS TRIGGER AS $$
DECLARE
  new_ref VARCHAR(50);
  year_num TEXT := TO_CHAR(NOW(), 'YYYY');
  next_num INTEGER := 1;
BEGIN
  -- Trouver le dernier numéro de l'année
  SELECT COALESCE(MAX(SUBSTRING(reference_client FROM 10 FOR 5))::INTEGER, 0) + 1
  INTO next_num
  FROM clients
  WHERE reference_client LIKE 'CLI-' || year_num || '-%';
  
  new_ref := 'CLI-' || year_num || '-' || LPAD(next_num::TEXT, 5, '0');
  
  NEW.reference_client := new_ref;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour générer la référence automatiquement (seulement si n'existe pas déjà)
DROP TRIGGER IF EXISTS set_client_reference ON clients;
DROP FUNCTION IF EXISTS generate_client_reference();

CREATE OR REPLACE FUNCTION generate_client_reference()
RETURNS TRIGGER AS $$
DECLARE
  new_ref VARCHAR(50);
  year_num TEXT := TO_CHAR(NOW(), 'YYYY');
  next_num INTEGER := 1;
BEGIN
  -- Trouver le dernier numéro de l'année
  SELECT COALESCE(MAX(SUBSTRING(reference_client FROM 10 FOR 5))::INTEGER, 0) + 1
  INTO next_num
  FROM clients
  WHERE reference_client LIKE 'CLI-' || year_num || '-%';
  
  new_ref := 'CLI-' || year_num || '-' || LPAD(next_num::TEXT, 5, '0');
  
  NEW.reference_client := new_ref;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_client_reference
  BEFORE INSERT ON clients
  FOR EACH ROW
  WHEN (NEW.reference_client IS NULL OR NEW.reference_client = '')
  EXECUTE FUNCTION generate_client_reference();
