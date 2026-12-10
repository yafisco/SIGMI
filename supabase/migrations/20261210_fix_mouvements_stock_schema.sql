-- Corriger le schéma de mouvements_stock pour correspondre à 009_gestion_commerciale.sql
-- L'ancien schéma n'avait pas de colonne source, il faut l'ajouter

-- 1. Supprimer les contraintes existantes
ALTER TABLE mouvements_stock DROP CONSTRAINT IF EXISTS check_type_mouvement;

-- 2. Ajouter la colonne source avec une valeur par défaut
ALTER TABLE mouvements_stock ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'ajustement';

-- 3. Mettre à jour les données existantes (accents vers sans accents)
UPDATE mouvements_stock SET type_mouvement = 'entree' WHERE type_mouvement = 'entrée';
UPDATE mouvements_stock SET type_mouvement = 'sortie' WHERE type_mouvement = 'sortie';
UPDATE mouvements_stock SET type_mouvement = 'ajustement' WHERE type_mouvement = 'ajustement';

-- 4. Renommer type_mouvement en type
ALTER TABLE mouvements_stock RENAME COLUMN type_mouvement TO type;

-- 5. Renommer date_mouvement en date
ALTER TABLE mouvements_stock RENAME COLUMN date_mouvement TO date;

-- 6. Renommer motif en notes
ALTER TABLE mouvements_stock RENAME COLUMN motif TO notes;

-- 7. Renommer created_by en responsable_id
ALTER TABLE mouvements_stock RENAME COLUMN created_by TO responsable_id;

-- 8. Recréer les contraintes CHECK
ALTER TABLE mouvements_stock ADD CONSTRAINT mouvements_stock_type_check
  CHECK (type IN ('entree', 'sortie', 'ajustement'));

ALTER TABLE mouvements_stock ADD CONSTRAINT mouvements_stock_source_check
  CHECK (source IN ('achat', 'vente', 'ajustement'));
