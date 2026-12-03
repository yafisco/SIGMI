-- Ajouter des champs à la table ventes pour la gestion améliorée des factures
-- Cette migration est rétrocompatible : les factures existantes auront des valeurs par défaut

-- Entité émettrice
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS entite_emettrice_id UUID REFERENCES entites_emettrices(id) ON DELETE SET NULL;

-- Type de document (facture, proforma, avoir)
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS type_document VARCHAR(20) DEFAULT 'facture';
ALTER TABLE ventes ADD CONSTRAINT check_type_document CHECK (type_document IN ('facture', 'proforma', 'avoir'));

-- Numéro de facture auto-généré
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS numero_facture VARCHAR(50);

-- Date d'échéance
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS date_echeance TIMESTAMP WITH TIME ZONE;

-- Référence / Objet
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS reference TEXT;

-- Référence du devis (optionnelle)
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS reference_devis VARCHAR(50);

-- Notes client (visibles sur le PDF)
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS notes_client TEXT;

-- Notes internes (non visibles sur le PDF)
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS notes_internes TEXT;

-- Commentaires
COMMENT ON COLUMN ventes.entite_emettrice_id IS 'ID de l''entité émettrice (Madina Infotech, GROUP MI, etc.)';
COMMENT ON COLUMN ventes.type_document IS 'Type de document : facture, proforma ou avoir';
COMMENT ON COLUMN ventes.numero_facture IS 'Numéro de facture auto-généré au format PREFIXE-TYPE-AAAA-0001';
COMMENT ON COLUMN ventes.date_echeance IS 'Date d''échéance de paiement';
COMMENT ON COLUMN ventes.reference IS 'Référence ou objet de la facture';
COMMENT ON COLUMN ventes.reference_devis IS 'Référence du devis d''origine (si conversion)';
COMMENT ON COLUMN ventes.notes_client IS 'Notes visibles par le client sur le PDF';
COMMENT ON COLUMN ventes.notes_internes IS 'Notes internes, non visibles sur le PDF';

-- Mise à jour des factures existantes pour la rétrocompatibilité
UPDATE ventes SET entite_emettrice_id = (SELECT id FROM entites_emettrices WHERE est_defaut = true LIMIT 1)
WHERE entite_emettrice_id IS NULL;

UPDATE ventes SET type_document = 'facture'
WHERE type_document IS NULL OR type_document = '';
