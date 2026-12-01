-- Ajouter les champs pour la gestion des factures (ventes)

-- Type de ligne : PRODUIT (avec stock) ou PRESTATION (sans stock)
ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS type_ligne VARCHAR(20) DEFAULT 'produit';
ALTER TABLE lignes_vente ADD CONSTRAINT check_type_ligne CHECK (type_ligne IN ('produit', 'prestation'));

-- Commentaire
COMMENT ON COLUMN lignes_vente.type_ligne IS 'Type de ligne : produit (contrôle du stock) ou prestation (désignation libre, sans stock)';

-- Statuts de facture
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS statut VARCHAR(50) DEFAULT 'émise';
ALTER TABLE ventes ADD CONSTRAINT check_statut CHECK (statut IN ('émise', 'en cours de paiement', 'payée', 'impayée'));

-- Commentaire
COMMENT ON COLUMN ventes.statut IS 'Statut de la facture : émise, en cours de paiement, payée, impayée';

-- Mode de paiement
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS mode_paiement VARCHAR(50);
ALTER TABLE ventes ADD CONSTRAINT check_mode_paiement CHECK (mode_paiement IN ('espèces', 'virement', 'chèque', 'Wave', 'Orange Money', NULL));

-- Commentaire
COMMENT ON COLUMN ventes.mode_paiement IS 'Mode de paiement : espèces, virement, chèque, Wave, Orange Money';

-- Date de paiement
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS date_paiement TIMESTAMP WITH TIME ZONE;

-- Commentaire
COMMENT ON COLUMN ventes.date_paiement IS 'Date à laquelle la facture a été marquée comme payée';

-- Numérotation automatique (à implémenter avec trigger ou application)
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS reference VARCHAR(50);
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS numero VARCHAR(50);

-- Commentaire
COMMENT ON COLUMN ventes.reference IS 'Référence interne de la facture';
COMMENT ON COLUMN ventes.numero IS 'Numéro de facture au format FA-AAAA-00001';

-- Montant payé
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS montant_paye INTEGER DEFAULT 0;

-- Commentaire
COMMENT ON COLUMN ventes.montant_paye IS 'Montant déjà payé sur la facture';

-- Devise FCFA (changer de price en prix_fcfa dans produits)
ALTER TABLE produits ADD COLUMN IF NOT EXISTS prix_fcfa INTEGER;
UPDATE produits SET prix_fcfa = price WHERE prix_fcfa IS NULL AND price IS NOT NULL;
-- Note : la colonne price sera supprimée plus tard après migration

-- Commentaire
COMMENT ON COLUMN produits.prix_fcfa IS 'Prix du produit en FCFA (sans centimes)';
