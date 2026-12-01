-- Créer la table mouvements_stock pour gérer les entrées, sorties et ajustements
CREATE TABLE IF NOT EXISTS mouvements_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produit_id UUID REFERENCES produits(id) ON DELETE CASCADE,
  type_mouvement VARCHAR(50) NOT NULL,
  quantite INTEGER NOT NULL,
  date_mouvement TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  motif TEXT,
  reference VARCHAR(100),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ajouter des contraintes de type de mouvement
ALTER TABLE mouvements_stock ADD CONSTRAINT check_type_mouvement CHECK (type_mouvement IN ('entrée', 'sortie', 'ajustement'));

-- Commentaires
COMMENT ON TABLE mouvements_stock IS 'Mouvements de stock : entrées, sorties et ajustements';
COMMENT ON COLUMN mouvements_stock.type_mouvement IS 'Type : entrée, sortie, ajustement';
COMMENT ON COLUMN mouvements_stock.quantite IS 'Quantité (positive pour entrée, négative pour sortie)';
COMMENT ON COLUMN mouvements_stock.motif IS 'Motif du mouvement (ex: réception, vente, casse, correction)';
COMMENT ON COLUMN mouvements_stock.reference IS 'Référence document (ex: n° BL, n° facture)';

-- RLS pour mouvements_stock
ALTER TABLE mouvements_stock ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view mouvements_stock"
  ON mouvements_stock FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole' OR profiles.role = 'back_office')
    )
  );

CREATE POLICY "Users can insert mouvements_stock"
  ON mouvements_stock FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND (profiles.role = 'direction_generale' OR profiles.role = 'commercial' OR profiles.role = 'responsable_pole' OR profiles.role = 'back_office')
    )
  );

-- Mettre à jour la table fournisseurs avec conditions de paiement
ALTER TABLE fournisseurs ADD COLUMN IF NOT EXISTS conditions_paiement VARCHAR(100);

-- Commentaire
COMMENT ON COLUMN fournisseurs.conditions_paiement IS 'Conditions de paiement (ex: 30 jours, 45 jours, à réception)';

-- Mettre à jour produits : remplacer price par prix_fcfa
-- Note : la colonne prix_fcfa a déjà été ajoutée dans une migration précédente
-- Cette migration s'assure que les données sont migrées
UPDATE produits SET prix_fcfa = price WHERE prix_fcfa IS NULL AND price IS NOT NULL;
