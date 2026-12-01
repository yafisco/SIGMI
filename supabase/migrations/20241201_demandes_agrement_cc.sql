-- Ajouter le champ CC dans la table demandes_agrement
ALTER TABLE demandes_agrement ADD COLUMN IF NOT EXISTS cc VARCHAR(500);

-- Commentaire
COMMENT ON COLUMN demandes_agrement.cc IS 'Adresses email en copie carbone (CC), séparées par des virgules';

-- Note : Ne pas ajouter de contrainte CHECK sur statut car l'enum PostgreSQL gère déjà les valeurs valides
