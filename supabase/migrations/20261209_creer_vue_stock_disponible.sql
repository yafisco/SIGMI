-- Vue pour calculer le stock disponible depuis les mouvements
CREATE OR REPLACE VIEW v_stock_disponible AS
SELECT 
  p.id AS produit_id,
  p.designation,
  p.reference,
  COALESCE(
    SUM(CASE WHEN m.type_mouvement = 'entrée' THEN m.quantite ELSE 0 END) -
    SUM(CASE WHEN m.type_mouvement = 'sortie' THEN m.quantite ELSE 0 END),
    0
  ) AS stock_disponible
FROM produits p
LEFT JOIN mouvements_stock m ON m.produit_id = p.id
GROUP BY p.id, p.designation, p.reference;

COMMENT ON VIEW v_stock_disponible IS 'Stock disponible calculé depuis les mouvements de stock';
