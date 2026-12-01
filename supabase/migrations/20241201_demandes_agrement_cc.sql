-- Ajouter le champ CC dans la table demandes_agrement
ALTER TABLE demandes_agrement ADD COLUMN IF NOT EXISTS cc VARCHAR(500);

-- Commentaire
COMMENT ON COLUMN demandes_agrement.cc IS 'Adresses email en copie carbone (CC), séparées par des virgules';

-- Supprimer l'ancienne contrainte si elle existe
ALTER TABLE demandes_agrement DROP CONSTRAINT IF EXISTS check_statut_agrement;

-- Ajouter la nouvelle contrainte de statut avec des valeurs sans espaces (compatibles avec l'enum)
ALTER TABLE demandes_agrement ADD CONSTRAINT check_statut_agrement CHECK (statut IN ('soumise', 'en_examen', 'approuvee', 'refusee'));
