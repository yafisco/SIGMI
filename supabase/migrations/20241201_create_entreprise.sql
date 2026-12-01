-- Créer la table entreprise pour stocker les informations légales saisies une fois
CREATE TABLE IF NOT EXISTS entreprise (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom VARCHAR(255) NOT NULL,
  slogan VARCHAR(255),
  adresse TEXT,
  ville VARCHAR(100),
  pays VARCHAR(100),
  ninea VARCHAR(50),
  rccm VARCHAR(50),
  telephone VARCHAR(20),
  email VARCHAR(255),
  site_web VARCHAR(255),
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ajouter un commentaire pour documenter la table
COMMENT ON TABLE entreprise IS 'Informations légales de GROUP MI, saisies une fois et reprises sur tous les documents (devis, BL, factures)';

-- Créer un trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_entreprise_updated_at
  BEFORE UPDATE ON entreprise
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insérer les informations de GROUP MI (une seule ligne)
INSERT INTO entreprise (
  nom,
  slogan,
  adresse,
  ville,
  pays,
  ninea,
  rccm,
  telephone,
  email
) VALUES (
  'GROUP MI',
  'Diversifier, innover, impacter',
  'Dixième Riaom, Derrière la Manufacture',
  'Thiès',
  'Sénégal',
  NULL, -- À compléter
  NULL, -- À compléter
  NULL, -- À compléter
  NULL  -- À compléter
) ON CONFLICT DO NOTHING;
