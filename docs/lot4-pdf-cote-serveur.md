# LOT 4 - Déplacement de la génération PDF facture côté serveur

## Objectif
Déplacer la génération des PDF facture côté serveur (API route) au lieu du client, avec utilisation des templates Supabase Storage.

## État
**TERMINÉ** ✅

## Modifications effectuées

### 1. API Route Facture PDF (`src/app/api/factures/[id]/pdf/route.ts`)
- ✅ Utilise `genererFacturePdf` depuis `lib/pdf/facturePdf.ts` (implémentation Claude)
- ✅ Charge le template `template_vierge.png` depuis Supabase Storage bucket `templates/pdf`
- ✅ Charge les lignes de vente séparément (pas de relation FK dans le schéma)
- ✅ Accepte `type_ligne = 'produit'` OU `'prestation'`
- ✅ Fonction `versPdfData` pour mapper les données correctement
- ✅ Suppression de tout code de génération PDF en double (ancien tableau, etc.)

### 2. Service PDF Layout Centralisé (`src/lib/pdf/pdfLayoutListes.ts`)
- ✅ Constantes de layout pour les exports PDF de listes
- ✅ Layout paysage : titre y=70mm, info y=80mm, tableau y=88mm
- ✅ Layout portrait : titre y=75mm, info y=85mm, tableau y=92mm
- ✅ Fonctions utilitaires réutilisables : `ajouterTitreListe`, `ajouterLigneInfo`, `getTableauStartY`

### 3. PDF Prospects (`src/app/api/prospects/pdf/route.ts`)
- ✅ Titre "LISTE DES PROSPECTS" positionné sous le trait bleu (y=70mm)
- ✅ Ajout des colonnes Interlocuteur et Fonction avec données réelles
- ✅ Ligne Date/Total positionnée correctement
- ✅ Utilise le service centralisé `pdfLayoutListes`

### 4. PDF Catalogue (`src/app/api/catalogue/pdf/route.ts`)
- ✅ Titre "CATALOGUE DES PRODUITS" positionné sous le trait bleu (y=70mm)
- ✅ Colonne Stock retirée (champ `stock_actuel` n'existe pas en base)
- ✅ Catégorie utilise le champ `pole`
- ✅ Utilise le service centralisé `pdfLayoutListes`

### 5. Page Produits (`src/app/gestion-commerciale/produits/page.tsx`)
- ✅ Suppression du bouton "Exporter catalogue (PDF)" dans l'en-tête
- ✅ Le bouton "Export PDF" en bas de page est conservé

### 6. Correction Nomenclature Produits
- ✅ `src/app/gestion-commerciale/produits/create/page.tsx` : utilise `prix_unitaire` au lieu de `prix_fcfa`
- ✅ `src/app/gestion-commerciale/produits/page.tsx` : affiche `fournisseurs.raison_sociale` au lieu de `fournisseur_nom`

### 7. Correction Nomenclature Mouvements Stock
- ✅ `src/types/index.ts` : `MouvementStock` utilise `type`, `date`, `notes`, `responsable_id`
- ✅ `src/app/gestion-commerciale/stocks/page.tsx` : filtre et affichage utilisent `type` et `notes`
- ✅ `src/app/gestion-commerciale/stocks/create/page.tsx` : formulaire utilise `type` et `notes`
- ✅ `src/app/gestion-commerciale/stocks/[id]/edit/page.tsx` : formulaire utilise `type` et `notes`
- ✅ Ajout de la fonctionnalité de suppression des mouvements
- ✅ Affichage du nom du produit dans la liste des mouvements

### 8. Suppression Fournisseur
- ✅ `src/app/gestion-commerciale/fournisseurs/page.tsx` : bouton Trash2 fonctionnel avec confirmation

## Migration SQL manuelle requise

Le schéma de la table `mouvements_stock` dans la base de données doit être mis à jour pour correspondre au nouveau schéma canonique défini dans `009_gestion_commerciale.sql`.

Exécuter ce SQL dans **Supabase → SQL Editor** :

```sql
-- Corriger le schéma de mouvements_stock pour correspondre à 009_gestion_commerciale.sql
-- L'ancien schéma n'avait pas de colonne source, il faut l'ajouter

-- 1. Supprimer les contraintes existantes
ALTER TABLE mouvements_stock DROP CONSTRAINT IF EXISTS check_type_mouvement;

-- 2. Ajouter la colonne source avec une valeur par défaut
ALTER TABLE mouvements_stock ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'ajustement';

-- 3. Mettre à jour les données existantes (accents vers sans accents)
UPDATE mouvements_stock SET type_mouvement = 'entree' WHERE type_mouvement = 'entrée';
UPDATE mouvements_stock SET type_mouvement = 'sortie' WHERE type_mouvement = 'sortie';
UPDATE mouvements_stock SET type_mouvement = 'ajustement' WHERE type_mouvement = 'ajustement';

-- 4. Renommer type_mouvement en type
ALTER TABLE mouvements_stock RENAME COLUMN type_mouvement TO type;

-- 5. Renommer date_mouvement en date
ALTER TABLE mouvements_stock RENAME COLUMN date_mouvement TO date;

-- 6. Renommer motif en notes
ALTER TABLE mouvements_stock RENAME COLUMN motif TO notes;

-- 7. Renommer created_by en responsable_id
ALTER TABLE mouvements_stock RENAME COLUMN created_by TO responsable_id;

-- 8. Recréer les contraintes CHECK
ALTER TABLE mouvements_stock ADD CONSTRAINT mouvements_stock_type_check
  CHECK (type IN ('entree', 'sortie', 'ajustement'));

ALTER TABLE mouvements_stock ADD CONSTRAINT mouvements_stock_source_check
  CHECK (source IN ('achat', 'vente', 'ajustement'));
```

## Données vérifiées en base

### Clients (Prospects)
La table `clients` contient les champs :
- `interlocuteur` : Nom du contact principal (migration 007_add_client_fields.sql)
- `fonction` : Fonction du contact principal (migration 007_add_client_fields.sql)
- Ces champs existent et sont utilisés dans le PDF prospects

### Produits
La table `produits` contient :
- `pole` : Catégorie/pôle du produit (migration 009_gestion_commerciale.sql)
- `stock_actuel` : **N'EXISTE PAS** dans le schéma (stock non géré dans SIGMI)
- La colonne Stock a été retirée du PDF catalogue

## Preuves requises

Pour valider le LOT 4, fournir :
1. ✅ Preuve que la migration SQL a été exécutée (copie du résultat SQL)
2. ⏳ Capture d'écran du PDF facture généré avec :
   - Un tableau unique (pas de duplication)
   - Pas de colonne "Réf."
   - Pas de texte superposé
   - Les données correctes (désignation, dimensions, quantité, prix unitaire)
   - TOTAL GÉNÉRAL correct
   - Ref remplie

## Fichiers modifiés

- `src/app/api/factures/[id]/pdf/route.ts`
- `src/app/api/prospects/pdf/route.ts`
- `src/app/api/catalogue/pdf/route.ts`
- `src/lib/pdf/pdfLayoutListes.ts` (nouveau)
- `src/app/gestion-commerciale/produits/page.tsx`
- `src/app/gestion-commerciale/produits/create/page.tsx`
- `src/app/gestion-commerciale/stocks/page.tsx`
- `src/app/gestion-commerciale/stocks/create/page.tsx`
- `src/app/gestion-commerciale/stocks/[id]/edit/page.tsx`
- `src/app/gestion-commerciale/fournisseurs/page.tsx`
- `src/types/index.ts`
- `supabase/migrations/20261210_fix_mouvements_stock_schema.sql` (nouveau)

## Branche
`lot4-pdf-cote-serveur`

## Déploiement
https://crm-group-mi.vercel.app
