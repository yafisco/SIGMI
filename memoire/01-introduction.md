# Introduction générale

## Contexte

Dans un contexte économique mondialisé et compétitif, les entreprises africaines font face à des défis majeurs : digitalisation accélérée, gestion de données multi-sites, nécessité d'une vision transversale sur les activités. Les structures holding, regroupant plusieurs pôles d'activité, doivent coordonner des opérations disparates tout en maintenant une cohérence stratégique.

C'est dans ce cadre que s'inscrit le stage de fin d'études d'Ibrahima Tonton YAFA, étudiant en Master Systèmes d'Information à l'Université Alioune Diop de Bambey, réalisé du 21 septembre 2026 au 21 mars 2027 au sein de GROUP MI, holding sénégalais basé à Thiès. L'entreprise, constituée d'une seule entité légale mais structurée en six pôles d'activité distincts, identifiait un besoin critique : disposer d'un système d'information centralisé offrant une vision 360° sur l'ensemble de ses opérations.

Au début du stage, GROUP MI opérait avec des outils fragmentés : fichiers Excel disparates, applications non intégrées, processus manuels. Chaque pôle gérait ses clients, projets et facturation de manière autonome, sans visibilité transversale. La Direction Générale ne disposait pas d'outils de pilotage en temps réel, et les collaborateurs perdaient un temps considérable dans des tâches administratives répétitives.

## Problématique

Comment concevoir et déployer un système d'information centralisé multi-pôles qui offre une vision 360° sur les activités d'un holding tout en garantissant un cloisonnement sécurisé par pôle et par rôle ?

Cette problématique se décline en plusieurs sous-questions :
- Quelles sont les spécificités métier d'un holding multi-pôles en Afrique de l'Ouest ?
- Quelles solutions existantes sur le marché répondent à ce besoin, et pourquoi une solution sur mesure est-elle justifiée ?
- Comment concevoir une architecture qui assure la centralisation des données tout en respectant les contraintes de confidentialité par pôle ?
- Quels choix technologiques permettent un développement rapide, sécurisé et évolutif ?
- Comment évaluer l'adoption et l'efficacité d'un tel système auprès des utilisateurs finaux ?

## Objectifs

### Objectif général

Concevoir et déployer SIGMI (Système d'Information GROUP MI), une plateforme web centralisée offrant une vision 360° sur les activités de GROUP MI, avec un cloisonnement par pôle basé sur les rôles utilisateurs.

### Objectifs spécifiques

1. Analyser l'existant et identifier les besoins métier via une démarche Design Thinking
2. Concevoir l'architecture du système (base de données, interfaces, flux de données)
3. Implémenter les modules principaux : Commercial, Finance, Pôle, Direction Générale
4. Mettre en place des politiques de sécurité basées sur les rôles (RBAC) et les pôles
5. Déployer la solution en production et former les utilisateurs
6. Évaluer l'adoption et identifier les axes d'amélioration

## Méthodologie

La méthodologie adoptée combine deux approches complémentaires :

**Design Thinking** pour la phase d'analyse des besoins :
- Empathie : entretiens avec les utilisateurs de chaque pôle, observation des processus existants
- Définition : synthèse des besoins, identification des points de friction
- Idéation : brainstorming de solutions, esquisses d'interfaces
- Prototype : développement itératif avec validation régulière
- Test : tests utilisateurs, ajustements continus

**Développement logiciel agile** pour la phase de réalisation :
- Itérations successives du cahier des charges (v1 à v4) validées par la Direction Générale
- Développement assisté par intelligence artificielle (agent Devin) avec supervision humaine
- Déploiement continu sur environnement de préproduction (Vercel Preview)
- Validation fonctionnelle et sécurité avant mise en production

Le développement a été réalisé sur une période de 6 mois, avec des livraisons par lots selon le cahier des charges v4 (Lot 1 à Lot 8).

## Annonce du plan

Ce mémoire s'organise en trois parties.

La **première partie** présente le cadre général et l'étude préalable. Le chapitre 1 décrit GROUP MI, son historique, ses pôles et son organisation. Le chapitre 2 expose le cadre théorique : notions de systèmes d'information, ERP/CRM, contrôle d'accès basé sur les rôles, et état de l'art des solutions existantes. Le chapitre 3 analyse l'existant avant SIGMI, les outils utilisés et les besoins identifiés.

La **deuxième partie** traite de l'analyse et de la conception. Le chapitre 4 spécifie les besoins fonctionnels et non fonctionnels par espace utilisateur. Le chapitre 5 présente la conception UML : diagrammes de cas d'utilisation, de séquence, de classes, MCD/MLD dérivé du schéma Supabase, diagramme d'activité et diagramme de déploiement.

La **troisième partie** couvre la réalisation et l'évaluation. Le chapitre 6 détaille l'architecture globale et justifie les choix technologiques (Next.js, Supabase, Vercel). Le chapitre 7 décrit l'implémentation : organisation du projet, authentification, cloisonnement par RLS, présentation de chaque espace avec captures d'écran et extraits de code. Le chapitre 8 aborde la sécurité, les tests (cloisonnement, fonctionnels) et l'évaluation avec indicateurs d'usage et retours utilisateurs. Le chapitre 9 présente la gestion de projet : planning, évolution du cahier des charges, difficultés rencontrées et compétences acquises.

La conclusion générale synthétise les apports du projet et propose des perspectives : extension aux modules Trésorerie et Marketing, déploiement sur les six pôles, intégration d'analyses prédictives par IA, et développement d'une application mobile.
