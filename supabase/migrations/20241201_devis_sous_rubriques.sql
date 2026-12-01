-- Ajouter sous_rubriques à la table devis
ALTER TABLE devis ADD COLUMN IF NOT EXISTS sous_rubriques JSONB DEFAULT '[]'::jsonb;

-- Commentaire
COMMENT ON COLUMN devis.sous_rubriques IS 'Sous-rubriques du devis pour organiser les lignes en sections';

-- Ajouter signature à la table devis
ALTER TABLE devis ADD COLUMN IF NOT EXISTS signature VARCHAR(255);

-- Commentaire
COMMENT ON COLUMN devis.signature IS 'Nom du signataire pour la signature numérique';

-- Ajouter tva_active à la table devis
ALTER TABLE devis ADD COLUMN IF NOT EXISTS tva_active BOOLEAN DEFAULT false;

-- Commentaire
COMMENT ON COLUMN devis.tva_active IS 'Indique si la TVA 18% est activée pour ce devis';
