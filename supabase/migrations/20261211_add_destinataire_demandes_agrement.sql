-- Ajouter la colonne destinataire à la table demandes_agrement
-- Utilisée pour l'envoi d'email des demandes d'agrément

ALTER TABLE public.demandes_agrement
ADD COLUMN IF NOT EXISTS destinataire VARCHAR(500);

COMMENT ON COLUMN public.demandes_agrement.destinataire IS 'Adresse email du destinataire pour l''envoi de la demande d''agrément';
