# Cahier des Charges SIGMI v4.0

**Système d'Information GROUP MI**  
**Version 4.0**  
**Date : 26 novembre 2026**

---

## Informations sur l'entreprise

**GROUP MI** - UNE seule entité légale
- **Logo** : Unique
- **NINEA** : Unique
- **RCCM** : Unique
- **Slogan** : « Diversifier, innover, impacter »
- **Adresse** : Dixième Riaom, Derrière la Manufacture, Thiès
- **Partenaire** : Modera Tech

**6 Pôles d'activité**
| Code | Nom | Type d'activité |
|------|-----|-----------------|
| ING | Ingénierie Informatique | Prestations |
| BTP | Génie Civil & BTP | Travaux, études, acomptes |
| ENR | Transition Énergétique | Matériel + installation |
| TRD | Trading International | Marchandises (stock) |
| AGR | Agro Business | Produits (stock) |
| CIIE | Centre d'Incubation et d'Impulsion des Entreprises | Prestations |

---

## Historique des versions

| Version | Date | Changements majeurs |
|---------|------|-------------------|
| v1.0 | Octobre 2026 | Version initiale - Structure de base |
| v2.0 | Novembre 2026 | Ajout des modules Commercial, Finance, Recrutement |
| v3.0 | Novembre 2026 | Amélioration RLS, notifications, demandes d'agrément |
| v4.0 | 26 novembre 2026 | Réunion DG - Refonte Facturation, Stocks, Logo, Fonction utilisateur |

---

## Changements v4.0

### Principales décisions de la réunion DG

1. **Facturation centralisée** : UN SEUL module Facturation pour les 6 pôles
2. **Gestion par pôle** : Chaque utilisateur ne voit que ses pôles (DG et comptable : sélecteur)
3. **Numérotation** : Suite continue (FA-AAAA-00001) ; série par pôle optionnelle (validation comptable)
4. **BL = Bordereau de Livraison** : Terme officiel chez GROUP MI
5. **Infos légales** : Saisies une seule fois (table entreprise) et reprises sur tous les documents
6. **Lignes de devis/facture** : PRODUIT (avec stock) ou PRESTATION (sans stock)
7. **Devise** : FCFA partout, sans centimes
8. **Logo client** : Upload dans formulaire, affichage dans liste/fiche/documents
9. **Fonction utilisateur** : Nouveau champ, affiché dans workspace et liste utilisateurs
10. **Formatage des noms** : Majuscule au début de chaque mot (ex. "Mariama Ndiaye")

---

## Matrice des droits (Rôle × Module × Action)

| Rôle | Clients | Prospects | Devis | BL | Factures | Stocks | Demandes Agrément | Rapports |
|------|---------|----------|-------|----|----------|--------|-------------------|----------|
| **Direction Générale** | CRUDE | CRUDE | CRUDE | CRUDE | Lecture globale | Lecture globale | CRUDE | Tous |
| **Commercial** | CRUDE (son pôle) | CRUDE (son pôle) | CRUDE (son pôle) | CRUDE (son pôle) | Lecture (son pôle) | Lecture (son pôle) | Lecture (son pôle) | Son pôle |
| **Responsable Pôle** | CRUDE (son pôle) | CRUDE (son pôle) | CRUDE (son pôle) | CRUDE (son pôle) | Lecture (son pôle) | CRUDE (son pôle) | CRUDE (son pôle) | Son pôle |
| **Finance Comptabilité** | Lecture | Lecture | Lecture | Lecture | CRUDE (validation payé) | Lecture | Lecture | Tous |
| **Back Office** | Lecture | Lecture | Lecture | Lecture | Lecture | Lecture | Lecture | Aucun |
| **Admin** | CRUDE | CRUDE | CRUDE | CRUDE | CRUDE | CRUDE | CRUDE | Tous |

**Légende** : C = Créer, R = Lire, U = Modifier, D = Supprimer, E = Exporter

---

## Points à clarifier

1. **Avoirs sur facture** : « Donner le langage et demander un avoir » - Comment gérer les avoirs sur facture ?
2. **Dongles** : « Dongles à l'extérieur » - De quoi s'agit-il exactement ?
3. **Immobilier** : Locations, terrains - Rattaché au pôle BTP ?
4. **Stocks** : « Quantité et nombres » - Quels nombres en plus de la quantité ?
5. **Numérotation** : Unique ou par pôle (avec validation comptable) ?
6. **Tableau de bord DG** : Contenu détaillé - Quels KPIs exacts ?
7. **Menus à valider** : Quels sont les « deux menus » à valider avant le point avec Modera Tech (Facturation et Demandes d'agrément ?)
8. **Modèles de documents** : Comment résoudre le partage des modèles de documents entre utilisateurs ?

---

## Plan de mise en œuvre par lots

### Lot 1 : Corrections immédiates (Semaine 1)
- [ ] Formatage des noms (majuscule au début de chaque mot)
- [ ] Ajout champ "Fonction" dans le profil utilisateur
- [ ] Affichage de la fonction dans les workspaces
- [ ] Logo client : upload dans formulaire et affichage dans liste
- [ ] Correction des bugs de suppression (contacts, tâches, projets)

### Lot 2 : Module Facturation v4 (Semaines 2-3)
- [ ] Renommer "Vente" en "Facturation"
- [ ] Table entreprise (infos légales saisies une fois)
- [ ] Sélecteur de pôle pour DG et comptable
- [ ] Lignes PRODUIT vs PRESTATION
- [ ] Blocage si quantité > stock
- [ ] Statuts facturation (émise, en cours de paiement, payée, impayée)
- [ ] Marquer comme payée + mode de paiement
- [ ] Totaux clairs (HT, TVA, TTC, payé, reste)
- [ ] Numérotation continue (FA-AAAA-00001)

### Lot 3 : Devis et BL (Semaine 4)
- [ ] Dupliquer → + Ajouter un produit
- [ ] Remise, TVA 18% activable
- [ ] Conditions de paiement
- [ ] Notes, signature numérique, sous-rubriques
- [ ] Devis accepté → BL → facture (sans ressaisie)
- [ ] Terminologie BL = Bordereau de Livraison

### Lot 4 : Stocks et Fournisseurs (Semaine 5)
- [ ] Mouvements (entrée/sortie/ajustement)
- [ ] Produits : désignation, description, pôle, prix FCFA, image
- [ ] Fournisseurs : raison sociale, contact, secteur, conditions paiement
- [ ] Liste filtrable par secteur

### Lot 5 : Demandes d'agrément v4 (Semaine 6)
- [ ] Génération .docx modifiable
- [ ] Envoi direct (contenu corps + pièce jointe, champ CC)
- [ ] Validation du modèle de Mariama
- [ ] Bouton validation statut
- [ ] Graphique de statistiques
- [ ] Filtres par statut

### Lot 6 : Prospects et Clients v4 (Semaine 7)
- [ ] Convertir prospect en client (reprise logo et infos)
- [ ] Modifier directement un contact
- [ ] Champ civilité (M. / Mme)
- [ ] Logo GROUP MI dans l'app
- [ ] Référence client auto-générée
- [ ] Envoi groupé de mails
- [ ] Détail interaction (nombre liens, expéditeur, date)

### Lot 7 : Tableau de bord DG (Semaine 8)
- [ ] CA par pôle
- [ ] Impayés par pôle
- [ ] Total groupe
- [ ] Devis en cours
- [ ] Agréments en cours

### Lot 8 : RLS et Profils (Semaine 9)
- [ ] Table acces_poles (user_id, pole_id, peut_facturer)
- [ ] Comptable : voir toutes factures, peut_facturer = false
- [ ] Profils commerciaux par pôle
- [ ] Politique de gestion des profils

---

## Fonctionnalités détaillées

### A. Prospects et Clients

**User Story** : En tant que commercial, je veux gérer les prospects et clients avec leurs logos pour avoir une vue professionnelle.

**Critères d'acceptation** :
- ✅ Liste des prospects et clients avec logo
- ✅ Logo uploadable dans formulaire de création
- ✅ Logo modifiable et supprimable
- ✅ Bouton "Convertir en client" (reprise logo et infos)
- ✅ Référence client auto-générée
- ✅ Logo GROUP MI dans l'application
- ✅ Modification directe des contacts
- ✅ Champ civilité (M. / Mme)
- 🆕 Envoi groupé de mails programmés
- 🆕 Détail interaction (nombre liens, expéditeur, date)

**Champs** :
- nom, email, telephone, adresse, ville, pays
- logo_url (nouveau, Supabase Storage)
- civilité (nouveau : M. / Mme)
- reference_client (nouveau, auto-généré)
- interlocuteur, fonction
- statut (prospect/client)

**Tables Supabase** :
- `clients` : ajout colonne `logo_url`, `reference_client`, `civilité`
- `client-logos` (Storage bucket)

**Statut** : 🔧 À modifier (ajout civilité, reference, logo)
**Priorité** : P1

---

### B. Demandes d'agrément

**User Story** : En tant que DG, je veux gérer les demandes d'agrément avec un suivi clair et des statistiques visuelles.

**Critères d'acceptation** :
- ✅ Saisir la demande dans l'app
- ✅ Générer .docx modifiable
- ✅ Envoi direct (contenu corps + pièce jointe, champ CC)
- ✅ Bouton validation statut
- ✅ Statuts : Soumise, En examen, Approuvée, Refusée
- ✅ Liste filtrable par statut
- ✅ Graphique statistiques (gris, bleu, mauve, vert, rouge)
- 🔧 Validation du modèle de Mariama

**Champs** :
- libelle, client_id, pole
- statut (soumise/en_examen/approuvee/refusee)
- destinataire, cc (nouveau)
- contenu (nouveau)

**Tables Supabase** :
- `demandes_agrement` : ajout colonne `cc`

**Statut** : 🔧 À modifier (ajout CC, validation modèle)
**Priorité** : P1

---

### C. Suivi des demandes

**User Story** : En tant que DG, je veux un tableau de bord global pour suivre les demandes d'agrément.

**Critères d'acceptation** :
- 🆕 Tableau de bord global DG
- 🆕 CA et impayés par pôle
- 🆕 Total groupe
- 🆕 Devis en cours
- 🆕 Agréments en cours

**Champs** :
- Stats agrégées par pôle
- KPIs globaux

**Tables Supabase** :
- Nouvelle vue `v_dashboard_dg`

**Statut** : 🆕 Nouveau
**Priorité** : P2

---

### D. Produits

**User Story** : En tant que gestionnaire de stock, je veux gérer les produits avec leur pôle et leur prix en FCFA.

**Critères d'acceptation** :
- ✅ Désignation, description, pôle, prix FCFA
- ✅ Image facultative
- 🔧 Remplacer $ par FCFA

**Champs** :
- designation, description, pole_id
- prix_fcfa (nouveau, remplace price)
- image_url

**Tables Supabase** :
- `produits` : renommer `price` en `prix_fcfa`

**Statut** : 🔧 À modifier (remplacement devise)
**Priorité** : P1

---

### E. Fournisseurs

**User Story** : En tant que acheteur, je veux gérer les fournisseurs avec leurs conditions de paiement.

**Critères d'acceptation** :
- ✅ Raison sociale, contact, téléphone, email, secteur
- ✅ Conditions de paiement
- ✅ Liste filtrable par secteur

**Champs** :
- raison_sociale, contact, telephone, email
- secteur
- conditions_paiement (nouveau)

**Tables Supabase** :
- `fournisseurs` : ajout colonne `conditions_paiement`

**Statut** : 🔧 À modifier (ajout conditions paiement)
**Priorité** : P2

---

### F. Stocks

**User Story** : En tant que gestionnaire de stock, je veux suivre les mouvements de stock.

**Critères d'acceptation** :
- ✅ Mouvements entrée/sortie/ajustement
- ✅ Produit, quantité, date, motif
- 🔧 "Quantité et nombres" à clarifier

**Champs** :
- produit_id, quantite, date
- type_mouvement (entree/sortie/ajustement)
- motif
- nombres (nouveau, à clarifier)

**Tables Supabase** :
- `mouvements_stock` : ajout colonne `nombres`

**Statut** : 🔧 À modifier (clarifier nombres)
**Priorité** : P1

---

### G. Devis

**User Story** : En tant que commercial, je veux créer des devis qui se transforment en BL puis factures.

**Critères d'acceptation** :
- ✅ Client, objet, lignes
- 🔧 Dupliquer → + Ajouter un produit
- ✅ Supprimer une ligne
- ✅ Remise
- ✅ TVA 18% activable (HT/TTC)
- ✅ Conditions (comptant, acompte, 30j, 45j)
- ✅ Notes, signature numérique, sous-rubriques
- 🆕 Devis accepté → BL → facture (sans ressaisie)

**Champs** :
- client_id, objet
- lignes (produit_id ou prestation, quantite, prix_unitaire)
- remise, tva_active
- conditions_paiement
- notes, signature, sous_rubriques

**Tables Supabase** :
- `devis` : ajout colonne `sous_rubriques`
- `lignes_devis` : distinguer produit vs prestation

**Statut** : 🔧 À modifier (terminologie BL, flux devis→BL→facture)
**Priorité** : P1

---

### H. Facturation (ancien "Vente")

**User Story** : En tant que commercial/comptable, je veux gérer les factures avec contrôle de stock et suivi des paiements.

**Critères d'acceptation** :
- 🔧 Renommer "Vente" en "Facturation"
- ✅ Totaux clairs (HT, TVA, TTC, payé, reste)
- 🆕 Bloquer si quantité > stock
- 🆕 Changer de pôle (utilisateurs multi-pôles)
- 🆕 Statuts : émise, en cours de paiement, payée, impayée
- 🆕 Marquer comme payée + mode (espèces, virement, chèque, Wave, Orange Money) + date
- 🆕 Profils commerciaux par pôle
- 🆕 Politique de gestion des profils

**Champs** :
- numero_facture (nouveau, FA-AAAA-00001)
- client_id, pole_id
- statut (emise/en_cours/payee/impayee)
- lignes (produit ou prestation)
- totaux (ht, tva, ttc, paye, reste)
- mode_paiement, date_paiement

**Tables Supabase** :
- `factures` : renommer, ajouter statuts, mode_paiement
- `acces_poles` (nouveau) : user_id, pole_id, peut_facturer
- `entreprise` (nouveau) : infos légales saisies une fois

**Statut** : 🔧 À modifier (refonte complète)
**Priorité** : P1

---

### I. Autres

**User Story** : En tant qu'administrateur, je veux partager les modèles de documents entre utilisateurs.

**Critères d'acceptation** :
- 🔧 Résoudre le partage des modèles de documents
- 🔧 Valider les menus en interne avant point Modera Tech

**Champs** :
- modele_document (partagé ou personnel)

**Tables Supabase** :
- `modeles_documents` : ajout colonne `partage`

**Statut** : 🔧 À modifier (clarifier partage)
**Priorité** : P3

---

### J. Utilisateurs et Workspaces

**User Story** : En tant qu'utilisateur, je veux voir mon nom et ma fonction formatés correctement dans l'application.

**Critères d'acceptation** :
- ✅ Noms avec majuscule au début de chaque mot
- ✅ Fonction affichée sous le nom (workspace, sidebar, en-tête, carte)
- 🆕 Champ fonction modifiable par admin
- 🆕 Formatage à l'enregistrement (nouveaux utilisateurs)
- ✅ Préserver sigles (BTP, CIIE, DG) et particules/apostrophes

**Champs** :
- nom, prenom (formatés)
- fonction (nouveau)
- role, pole

**Tables Supabase** :
- `profiles` : ajout colonne `fonction`
- `collaborateurs` : ajout colonne `fonction`

**Statut** : 🔧 À modifier (ajout fonction, formatage)
**Priorité** : P1

---

## Tableau récapitulatif par module

| Module | Fonctionnalités | Statut | Priorité |
|--------|----------------|--------|----------|
| Prospects/Clients | Logo, civilité, référence, conversion | 🔧 | P1 |
| Demandes agrément | .docx, envoi direct, CC, graphiques | 🔧 | P1 |
| Suivi demandes | Tableau de bord DG | 🆕 | P2 |
| Produits | Prix FCFA, image | 🔧 | P1 |
| Fournisseurs | Conditions paiement | 🔧 | P2 |
| Stocks | Mouvements, nombres | 🔧 | P1 |
| Devis | BL, flux devis→BL→facture | 🔧 | P1 |
| Facturation | Refonte complète, pôles, profils | 🔧 | P1 |
| Documents | Partage modèles | 🔧 | P3 |
| Utilisateurs | Fonction, formatage noms | 🔧 | P1 |

---

## Architecture technique

### Stack actuel
- Frontend : Next.js 16.3.6, React, TypeScript, Tailwind CSS
- Backend : Supabase (PostgreSQL, Auth, Storage, Realtime)
- Auth : Supabase Auth
- RLS : Politiques par pôle (table acces_poles)
- Storage : Supabase Storage (client-logos, documents)

### Nouveaux buckets Storage
- `client-logos` : Logos des entreprises (public)
- `documents` : Modèles et documents partagés

---

## Contraintes

- Devise : FCFA uniquement, sans centimes
- Numérotation : FA-AAAA-00001 (continue) ou par pôle (validation comptable)
- BL = Bordereau de Livraison (terminologie officielle)
- Infos légales : Table entreprise unique
- RLS : Chaque utilisateur ne voit que ses pôles (sauf DG et comptable)
- Comptable : Peut voir toutes factures, ne peut pas facturer

---

## Livrables

- [ ] Cahier des charges v4.0 (ce document)
- [ ] PDF professionnel avec en-tête "Ibrahima Tonton yafa"
- [ ] Migration Supabase pour v4.0
- [ ] Implémentation Lot 1
- [ ] Implémentation Lot 2
- [ ] Implémentation Lot 3
- [ ] Implémentation Lot 4
- [ ] Implémentation Lot 5
- [ ] Implémentation Lot 6
- [ ] Implémentation Lot 7
- [ ] Implémentation Lot 8

---

**Document rédigé par : Ibrahima Tonton Yafa**  
**Stagiaire Développeur Front-End**  
**Groupe MI**  
**26 novembre 2026**
