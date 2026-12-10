# Incohérences de nomenclature détectées

## 1. Table mouvements_stock

**Base de données (migration 20241201_mouvements_stock.sql) :**
- `type_mouvement` (VARCHAR(50))
- `date_mouvement` (TIMESTAMP)
- `motif` (TEXT)
- `reference` (VARCHAR(100))

**TypeScript (src/types/index.ts) :**
- `type: MouvementType` (devrait être `type_mouvement`)
- `date: string` (devrait correspondre à `date_mouvement`)
- `notes?: string` (devrait correspondre à `motif`)
- Pas de champ `reference` dans le type

**Frontend :**
- `stocks/create/page.tsx` : utilise `type_mouvement` ✅ (correct)
- `stocks/page.tsx` : utilise `m.type` ❌ (incorrect)
- `stocks/[id]/edit/page.tsx` : utilise `type` ❌ (incorrect)

## 2. Table produits

**Base de données :**
- `prix_unitaire` (DECIMAL(15, 2))

**Frontend (avant correction) :**
- `produits/create/page.tsx` : utilisait `prix_fcfa` ❌ (corrigé en `prix_unitaire`)

## Actions requises

1. Mettre à jour le type TypeScript `MouvementStock` pour correspondre au schéma BD
2. Corriger les pages stocks/page.tsx et stocks/[id]/edit/page.tsx pour utiliser `type_mouvement`
3. Ajouter le champ `reference` au type TypeScript
