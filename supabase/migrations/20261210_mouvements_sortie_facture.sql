-- Fonction pour créer les mouvements de sortie lors de la validation d'une facture
CREATE OR REPLACE FUNCTION creer_mouvements_sortie_facture(p_facture_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_facture_date DATE;
BEGIN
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
  SET notes_internes = COALESCE(notes_internes, '') || '|Mouvements générés le ' || CURRENT_DATE
  WHERE id = p_facture_id;
END;
$$;

-- Fonction pour annuler les mouvements de sortie lors de l'annulation d'une facture
CREATE OR REPLACE FUNCTION annuler_mouvements_sortie_facture(p_facture_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insérer des mouvements d'entrée inverses pour annuler les sorties
  INSERT INTO mouvements_stock (produit_id, type_mouvement, quantite, source, notes, date)
  SELECT 
    ms.produit_id,
    'entrée',
    ms.quantite,
    'annulation',
    'Annulation facture N° ' || v.numero,
    CURRENT_DATE
  FROM mouvements_stock ms
  JOIN ventes v ON v.notes_internes LIKE '%Facture N° ' || v.numero || '%'
  WHERE ms.source = 'vente'
    AND ms.notes LIKE 'Facture N° ' || v.numero || '%'
    AND v.id = p_facture_id;

  -- Marquer la facture comme annulée
  UPDATE ventes
  SET statut = 'annule',
      notes_internes = COALESCE(notes_internes, '') || '|Mouvements annulés le ' || CURRENT_DATE
  WHERE id = p_facture_id;
END;
$$;
