-- Ajouter une colonne pour marquer les factures dont les mouvements ont été générés
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS mouvements_stock_genere BOOLEAN DEFAULT false;

-- Corriger la fonction de création de mouvements pour empêcher la double sortie
CREATE OR REPLACE FUNCTION creer_mouvements_sortie_facture(p_facture_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_facture_date DATE;
  v_deja_genere BOOLEAN;
BEGIN
  -- Vérifier si les mouvements ont déjà été générés
  SELECT mouvements_stock_genere INTO v_deja_genere
  FROM ventes
  WHERE id = p_facture_id;

  IF v_deja_genere THEN
    RETURN; -- Ne rien faire si déjà généré
  END IF;

  -- Récupérer la date de la facture
  SELECT date INTO v_facture_date
  FROM ventes
  WHERE id = p_facture_id;

  -- Insérer un mouvement de sortie pour chaque ligne de produit
  INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, source, notes, date)
  SELECT 
    lv.produit_id,
    'sortie',
    lv.quantite,
    'vente',
    'Facture N° ' || v.numero,
    COALESCE(v_facture_date, CURRENT_DATE)
  FROM lignes_vente lv
  JOIN ventes v ON v.id = lv.vente_id
  WHERE v.id = p_facture_id
    AND lv.produit_id IS NOT NULL
    AND lv.type_ligne = 'produit';

  -- Marquer la facture comme ayant généré les mouvements
  UPDATE ventes
  SET mouvements_stock_genere = true,
      notes_internes = COALESCE(notes_internes, '') || '|Mouvements générés le ' || CURRENT_DATE
  WHERE id = p_facture_id;
END;
$$;
