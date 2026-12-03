# Pages liminaires

## Page de garde

---

**UNIVERSITÉ ALIOUNE DIOP DE BAMBEY**

**UFR SATIC**

---

# MÉMOIRE DE FIN D'ÉTUDES
### Pour l'obtention du Diplôme de MASTER en Systèmes d'Information

---

**SUJET :**

# Conception et déploiement d'un système d'information centralisé multi-pôles :
## Le cas de SIGMI au sein de GROUP MI

---

**Présenté par :**

### Ibrahima Tonton YAFA
Licence en Systèmes, Réseaux & Télécommunications (2025)

---

**Stage pédagogique du 21 septembre 2026 au 21 mars 2027**

**Entreprise d'accueil :** GROUP MI (Thiès, Sénégal)

---

**Sous la direction de :**

[À COMPLÉTER : Nom du tuteur entreprise]

**Sous la supervision de :**

[À COMPLÉTER : Nom du tuteur académique]

---

**Année universitaire 2026-2027**

---

## Dédicaces

[À COMPLÉTER : Dédicaces personnelles]

---

## Remerciements

[À COMPLÉTER : Remerciements aux familles, tuteurs, collègues, encadrants]

---

## Sommaire

[Introduction générale]

[PARTIE 1 : Cadre général et étude préalable]
- Chapitre 1 : Présentation de GROUP MI
- Chapitre 2 : Cadre théorique
- Chapitre 3 : Étude de l'existant

[PARTIE 2 : Analyse et conception]
- Chapitre 4 : Spécification des besoins
- Chapitre 5 : Conception (UML)

[PARTIE 3 : Réalisation et évaluation]
- Chapitre 6 : Architecture et choix technologiques
- Chapitre 7 : Implémentation
- Chapitre 8 : Sécurité, tests et évaluation
- Chapitre 9 : Gestion de projet

[Conclusion générale et perspectives]

[Bibliographie]

[Annexes]

---

## Liste des sigles et abréviations

| Sigle | Signification |
|-------|--------------|
| BL | Bordereau de Livraison |
| CRUD | Create, Read, Update, Delete |
| DG | Direction Générale |
| ERP | Enterprise Resource Planning |
| FCFA | Franc CFA de l'Afrique de l'Ouest |
| HTML | HyperText Markup Language |
| IA | Intelligence Artificielle |
| MCD | Modèle Conceptuel de Données |
| MLD | Modèle Logique de Données |
| PFE | Projet de Fin d'Études |
| RBAC | Role-Based Access Control |
| RCCM | Registre du Commerce et du Crédit Mobilier |
| RLS | Row Level Security |
| RMBT | Renforcement des Moyens et des Bases de Travail |
| SaaS | Software as a Service |
| SIGMI | Système d'Information GROUP MI |
| SRT | Systèmes, Réseaux & Télécommunications |
| SQL | Structured Query Language |
| UFR | Unité de Formation et de Recherche |
| UML | Unified Modeling Language |

---

## Liste des figures

Figure 1.1 : Organigramme de GROUP MI
Figure 2.1 : Comparatif des solutions ERP/CRM du marché
Figure 4.1 : Diagramme de cas d'utilisation global
Figure 4.2 : Diagramme de cas d'utilisation - Espace Commercial
Figure 4.3 : Diagramme de cas d'utilisation - Espace Finance
Figure 4.4 : Diagramme de cas d'utilisation - Espace Pôle
Figure 4.5 : Diagramme de cas d'utilisation - Espace Direction Générale
Figure 5.1 : Diagramme de séquence - Authentification
Figure 5.2 : Diagramme de séquence - Redirection vers l'espace
Figure 5.3 : Diagramme de séquence - Création d'un client
Figure 5.4 : Diagramme de séquence - Consultation DG
Figure 5.5 : Diagramme de classes
Figure 5.6 : Modèle Conceptuel de Données (MCD)
Figure 5.7 : Diagramme d'activité - Création d'un devis
Figure 5.8 : Diagramme de déploiement
Figure 6.1 : Architecture globale de SIGMI
Figure 7.1 : [CAPTURE D'ÉCRAN : Page de connexion]
Figure 7.2 : [CAPTURE D'ÉCRAN : Espace Commercial - Prospection]
Figure 7.3 : [CAPTURE D'ÉCRAN : Espace Finance - Facturation]
Figure 7.4 : [CAPTURE D'ÉCRAN : Espace Pôle - Projets]
Figure 7.5 : [CAPTURE D'ÉCRAN : Espace Direction Générale - Dashboard]
Figure 9.1 : Diagramme de Gantt - Planning du projet

---

## Liste des tableaux

Tableau 2.1 : Comparatif Next.js vs React vs Vue vs Angular
Tableau 2.2 : Comparatif Supabase vs Firebase vs Prisma vs Direct SQL
Tableau 4.1 : Acteurs et besoins fonctionnels par espace
Tableau 4.2 : Besoins non fonctionnels
Tableau 6.1 : Justification des choix technologiques
Tableau 8.1 : Scénarios de test de cloisonnement RLS
Tableau 8.2 : Résultats des tests fonctionnels
Tableau 8.3 : Indicateurs d'usage [À COMPLÉTER]

---

## Résumé

Ce mémoire présente la conception et le déploiement de SIGMI (Système d'Information GROUP MI), un système d'information centralisé multi-pôles développé pour le holding sénégalais GROUP MI. L'entreprise, structurée en six pôles d'activité (Ingénierie Informatique, Génie Civil et BTP, Agrobusiness, Trading International, Transition Énergétique, Centre d'Incubation et d'Impulsion des Entreprises), disposait d'outils disparats et manquait de vision transversale sur ses activités.

L'objectif de ce projet était de construire une plateforme web unifiée offrant une vision 360° sur les données de l'entreprise, avec un cloisonnement par pôle basé sur les rôles utilisateurs. La méthodologie Design Thinking a guidé le projet, de l'empathie avec les utilisateurs jusqu'aux tests itératifs, avec quatre versions successives du cahier des charges validées par la Direction Générale.

L'architecture technique repose sur Next.js 16 pour le frontend, Supabase (PostgreSQL, Auth, Row Level Security) pour le backend, et un déploiement sur Vercel. Le développement a été assisté par une IA agent (Devin), avec une supervision humaine pour la validation des choix techniques et la qualité du code.

Le résultat est une plateforme opérationnelle comprenant les espaces Commercial (prospection, clients, devis, facturation), Finance (budgets, trésorerie), Pôle (projets, tâches, documents) et Direction Générale (vision globale, rapports). La sécurité est assurée par des politiques RLS granulaires basées sur les rôles (direction_generale, commercial, finance_comptabilite, responsable_pole, back_office, admin) et les pôles d'affectation.

Ce mémoire détaille le contexte de GROUP MI, l'état de l'art des solutions existantes, l'analyse des besoins, la conception UML, l'implémentation technique, les tests de sécurité et l'évaluation du déploiement. Les perspectives incluent l'extension aux modules Trésorerie et Marketing, l'intégration d'analyses prédictives par IA, et le développement d'une application mobile.

**Mots-clés :** Système d'information, ERP, CRM, Row Level Security, Next.js, Supabase, multi-tenancy, Design Thinking, Intelligence Artificielle assistée.

---

## Abstract

This thesis presents the design and deployment of SIGMI (Système d'Information GROUP MI), a centralized multi-pole information system developed for the Senegalese holding company GROUP MI. The company, structured in six business poles (Computer Engineering, Civil Engineering and BTP, Agribusiness, International Trading, Energy Transition, Incubation and Impulsion Center), had disparate tools and lacked transversal visibility on its activities.

The objective of this project was to build a unified web platform offering a 360° view of the company's data, with pole-based segmentation based on user roles. The Design Thinking methodology guided the project, from empathy with users to iterative testing, with four successive versions of the specifications validated by the General Management.

The technical architecture relies on Next.js 16 for the frontend, Supabase (PostgreSQL, Auth, Row Level Security) for the backend, and deployment on Vercel. Development was assisted by an AI agent (Devin), with human supervision for validating technical choices and code quality.

The result is an operational platform including the Commercial (prospecting, clients, quotes, invoicing), Finance (budgets, treasury), Pole (projects, tasks, documents) and General Management (global vision, reports) spaces. Security is ensured by granular RLS policies based on roles (direction_generale, commercial, finance_comptabilite, responsable_pole, back_office, admin) and assigned poles.

This thesis details the context of GROUP MI, the state of the art of existing solutions, the needs analysis, UML design, technical implementation, security tests, and deployment evaluation. Perspectives include extension to Treasury and Marketing modules, integration of predictive analytics by AI, and the development of a mobile application.

**Keywords:** Information system, ERP, CRM, Row Level Security, Next.js, Supabase, multi-tenancy, Design Thinking, AI-assisted development.
