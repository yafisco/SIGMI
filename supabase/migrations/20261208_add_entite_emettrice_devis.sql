-- Ajouter l'entité émettrice aux devis (cachet/logo sur le PDF, comme pour les factures)
ALTER TABLE devis
  ADD COLUMN IF NOT EXISTS entite_emettrice_id UUID REFERENCES entites_emettrices(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_devis_entite_emettrice ON devis(entite_emettrice_id);

COMMENT ON COLUMN devis.entite_emettrice_id IS 'Entité émettrice du devis (Madina Infotech ou GROUP MI), détermine le cachet du PDF';
