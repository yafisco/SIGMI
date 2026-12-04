-- Nettoyer les demandes d'agrément contenant la phrase de trop
-- Supprimer "Le Directeur Général GROUP MI Dans l'attente de votre réponse favorable, nous vous prions d'agréer, Monsieur, l'expression de nos salutations distinguée"

UPDATE demandes_agrement
SET decision = REPLACE(
  decision,
  'Le Directeur Général GROUP MI Dans l''attente de votre réponse favorable, nous vous prions d''agréer, Monsieur, l''expression de nos salutations distinguée',
  ''
)
WHERE decision LIKE '%Le Directeur Général GROUP MI Dans l''attente de votre réponse favorable%';

-- Afficher le nombre de lignes modifiées
-- Le résultat sera visible dans le SQL Editor après exécution
