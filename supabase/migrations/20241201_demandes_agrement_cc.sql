-- Ajouter le champ CC dans la table demandes_agrement
ALTER TABLE demandes_agrement ADD COLUMN IF NOT EXISTS cc VARCHAR(500);

-- Commentaire
COMMENT ON COLUMN demandes_agrement.cc IS 'Adresses email en copie carbone (CC), séparées par des virgules';

-- Mettre à jour le statut pour utiliser des majuscules (Soumise, En examen, Approuvée, Refusée)
-- Note : la contrainte CHECK devra être mise à jour si elle existe
ALTER TABLE demandes_agrement ADD CONSTRAINT IF NOT EXISTS check_statut_agrement CHECK (statut IN ('Soumise', 'En examen', 'Approuvée', 'Refusée'));
