-- Ajouter le champ fonction dans la table profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS fonction VARCHAR(100);

-- Ajouter le champ fonction dans la table collaborateurs
ALTER TABLE collaborateurs ADD COLUMN IF NOT EXISTS fonction VARCHAR(100);

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN profiles.fonction IS 'Fonction de l''utilisateur (ex: Directeur Général, Commerciale, Comptable)';
COMMENT ON COLUMN collaborateurs.fonction IS 'Fonction du collaborateur (ex: Directeur Général, Commerciale, Comptable)';
