# Audit Complet du Projet — ES ASSIST (ex-ÉLECTRO ASSIST 24H)

> **Date de l’audit :** 9 décembre 2026  
> **Document maître de référence :** `DOC_PROJET_ET_PLAN_DE_TRAVAIL_ES_ASSIST.md` (5 profils sans Évaluateur, modèle VTC par géolocalisation, certification via Service Client, 4 parcours d’authentification distincts).  
> **Sources inspectées :** `Doc Projet.docx`, `Architecture technique v2 - ÉLECTRO ASSIST 24H.docx`, `ELECTRO_ASSIST_24H_Doc1_Plan_de_travail.docx`, `ELECTRO_ASSIST_24H_Doc2_Normes_et_standards.docx`, `SUIVI_PLAN.md`, `DECISIONS_ETAPE_3.md`, `contracts/openapi/openapi.json`, `backend/`, `web/`, `mobile/`, `admin/`.

---

## 1. Verdict global : Est-ce que tout est prêt à 100 % ?

**Non.** Le projet est déjà bien avancé sur le socle et sur les étapes 0 à 7, mais **il n’est pas encore prêt pour la mise en production** pour trois raisons principales :

1. **Écart majeur entre le contrat OpenAPI (150 routes) et le Backend réel :** le frontend (`web/`, `mobile/`, `admin/`) appelle des routes de paiement, d’abonnement, de portefeuille, d’avis, de réclamations, de garanties, de suspensions et de textes légaux qui **existent dans `contracts/openapi/openapi.json` (mock Prism)** mais **ne sont pas encore codées dans `backend/`**.
2. **Écart majeur par rapport à `Doc Projet.docx` (source de vérité officielle retenue le 09/12/2026) :**
   - `Doc Projet.docx` prévoit **5 profils complets** : Utilisateur (Client), Électricien, **Marchand (boutiques de matériel électrique)**, **Livreur** et Administrateur (+ Évaluateur), ainsi que **2 parcours métier** (*Service* et *Achat de matériel avec retrait ou livraison*) et un modèle **Frais d’inscription + Portefeuille + Commission**.
   - `Architecture technique v2` et `Doc1` (§2.3) avaient retiré Marchands & Livreurs de la v1.
   - **Décision du 09/12/2026 :** `Doc Projet.docx` fait foi. En conséquence, les modules **Marchands**, **Catalogue & Commandes matériel**, **Livreurs & Livraisons** ainsi que le **Portefeuille / Frais d’inscription** doivent être ajoutés au Backend, au contrat OpenAPI et aux écrans applicatifs.
3. **Design & Finition Frontend :** la refonte visuelle sous le nom **ES ASSIST** vient d’être appliquée sur l’onboarding/accueil Mobile et démarrée sur le Héros Web ; il reste à harmoniser le reste des pages Web et la console Admin, et à ajouter le bouton `Retour` sur 8 pages Web principales.

---

## 2. État du Frontend (`web/`, `mobile/`, `admin/`)

### A. Mobile (`mobile/` — Expo / React Native)
* **Couverture fonctionnelle :** 28 écrans présents couvrant les parcours Client, Électricien et Évaluateur (auth OTP, profil, dossier pro, pièces justificatives, demandes, annuaire pro, missions, paiements, grand livre, abonnements, avis, réclamations, garanties, recours, notifications, mentions légales, demandes de données).
* **Design ES ASSIST appliqué :**
  * Marque et logo officiel intégrés (`Brand.tsx`, `esassist-logo.jpg`).
  * Onboarding plein écran 9:16 en 4 slides (Client, Électricien, Boutique matériel, Livreur) avec **Passer**, **Suivant** → **S’inscrire**, et adaptation automatique au thème clair/sombre du téléphone (`system`, sans bouton manuel de thème).
  * Connexion téléphone épurée (`+229`) avec tiroir du bas (*bottom sheet*) **WhatsApp / SMS**.
  * Espace connecté (`WorkspaceScreen.tsx`) avec Héros dynamique à vraies photos, recherche directe et grille Bento.
* **À compléter / vigilance :**
  * Tester tous les écrans post-connexion contre un vrai backend (actuellement seuls les écrans jusqu’à l’étape 7 existent côté serveur).
  * `tsc --noEmit` sur `mobile/` a rencontré une erreur interne de pile TypeScript (`Maximum call stack size exceeded`) alors que `oxlint src` (0 erreur) et `expo export --platform web` passent.

### B. Web (`web/` — React + TypeScript + Vite)
* **Couverture fonctionnelle :** 29 pages présentes (landing page, auth, espace client, espace pro, missions, paiements, avis, réclamations, garanties, recours, légal).
* **Design ES ASSIST démarré :**
  * Nom **ES ASSIST** + logo officiel intégrés (`index.html`, `Brand.tsx`).
  * `HeroSection.tsx` refait avec carrousel fluide automatique des 4 vraies photos, pilule en direct `24h/24`, bouton d’action et recherche par commune.
* **Reste à faire sur `web/` :**
  * Appliquer la logique **Gozem / Bento** sur `ProfilesSection.tsx` (les 4 profils), `ServicesSection.tsx`, `LoginPage.tsx` (flux épuré WhatsApp/SMS comme sur mobile) et `AppHomePage.tsx`.
  * Ajouter un bouton **`Retour`** explicite sur les 8 pages principales qui n’en ont pas encore : `AppHomePage` (si besoin), `ClaimsPage.tsx`, `DossierPage.tsx`, `LedgerPage.tsx`, `MissionsPage.tsx`, `ProDashboardPage.tsx`, `RequestsPage.tsx`, `SubscriptionPage.tsx`, `ProfileSetupPage.tsx`.

### C. Administration (`admin/` — React + TypeScript + Vite)
* **Couverture fonctionnelle :** 31 pages présentes (login TOTP, invitations, vérifications, documents, grilles et affectations d’évaluation, utilisateurs, paiements, réconciliation, règles de commission, abonnements, avis signalés, réclamations, garanties, suspensions, sauvegardes, posture sécurité, logs d’audit).
* **Reste à faire :** alignement visuel sur le nom **ES ASSIST** et le logo officiel, puis tests bout-en-bout une fois les modules manquants livrés côté backend.

---

## 3. État du Backend (`backend/`) — À transmettre au développeur Backend

Le backend NestJS + Prisma dispose actuellement de **19 modules** (`admin`, `audit`, `auth`, `catalog`, `closure`, `data-requests`, `devices`, `documents`, `evaluations`, `health`, `idempotency`, `messaging`, `missions`, `notifications`, `profiles`, `push`, `service-requests`, `users`, `verification`), de **41 modèles Prisma** et de **12 suites de tests e2e**.

### A. Ce qui EST fait dans `backend/` (Étapes 0 à 7)
* **Fondations & Auth :** santé (`/health`, `/health/ready`, `/version`), OTP téléphone, sessions/refresh/logout, auth admin + TOTP, invitations admin/évaluateur.
* **Profils & Référentiel :** `/me`, `/me/profile`, `/pro/profile`, `/specialties`, `/zones`, `/zones/nearby`, `/me/data-requests` (+ admin).
* **Confiance & Évaluations :** upload/téléchargement sécurisé des pièces justificatives (`/pro/documents/*`), vérifications admin (`/admin/verifications/*`), journal d’audit (`/admin/audit-logs`), grilles et évaluations terrain (`/admin/evaluation-grids/*`, `/evaluator/*`, `/pro/certification`).
* **Cœur métier Interventions :** demandes de panne (`/service-requests/*`, `/requests/*`), annuaire et favoris (`/professionals/*`, `/favorites/*`), propositions, missions, code d’arrivée, messagerie temps réel, devis, positions GPS, compte rendu et clôture (`/missions/*`, `/conversations/*`, `/quotes/*`).
* **Notifications & Appareils :** `/devices/*`, `/notifications/*`.

### B. Ce qui N’EST PAS FAIT dans `backend/` (bloquant pour le Frontend)

Toutes les routes ci-dessous sont déjà définies dans `contracts/openapi/openapi.json` et **déjà appelées par le frontend**, mais **absentes** de `backend/src/modules/` et `backend/prisma/schema.prisma` :

1. **Paiements, Mobile Money & Webhooks (Étape 8)** — *0 contrôleur, 0 modèle Prisma*
   * `POST /api/v1/payments/missions/{id}/intent`
   * `POST /api/v1/payments`, `GET /api/v1/payments/{id}`, `POST /api/v1/payments/{id}/confirm`
   * `GET /api/v1/payments/reconciliation`
   * `POST /api/v1/webhooks/payments/cinetpay` et `POST /api/v1/webhooks/payments/{provider}`
   * `GET /api/v1/admin/payments`, `GET /api/v1/admin/reconciliations`
   * `GET / PUT /api/v1/admin/commission-rules`

2. **Portefeuille / Grand livre & Abonnements (Étape 8)** — *0 contrôleur, 0 modèle Prisma*
   * `GET /api/v1/ledger/me`, `GET /api/v1/ledger/me/entries`
   * `GET /api/v1/subscriptions/mine`, `POST /api/v1/subscriptions`, `POST /api/v1/subscriptions/{id}/cancel`
   * `GET /api/v1/admin/subscriptions`

3. **Avis & Réputation (Étape 9)** — *0 contrôleur, 0 modèle Prisma*
   * `POST /api/v1/missions/{id}/reviews`, `GET /api/v1/professionals/{id}/reviews`, `GET /api/v1/professionals/{id}/reputation`
   * `POST /api/v1/reviews/{id}/response`, `POST /api/v1/reviews/{id}/contest`
   * `GET /api/v1/admin/reviews/flagged`, `POST /api/v1/admin/reviews/{id}/moderate`
   * `GET /api/v1/admin/reputation/indicators`, `GET /api/v1/admin/indicators`

4. **Réclamations & Garanties (Étape 9)** — *0 contrôleur, 0 modèle Prisma*
   * `POST / GET /api/v1/claims`, `GET /api/v1/claims/mine`, `GET /api/v1/claims/{id}`
   * `GET /api/v1/admin/claims`, `POST /api/v1/admin/claims/{id}/acknowledge`, `resolve`, `escalate`
   * `GET /api/v1/missions/{id}/guarantee`, `GET /api/v1/missions/{id}/warranty`, `POST /api/v1/warranties/{id}/requests`, `GET /api/v1/admin/guarantees`

5. **Suspensions & Recours (Étape 9)** — *0 contrôleur, 0 modèle Prisma*
   * `POST /api/v1/admin/professionals/{id}/suspend`, `GET /api/v1/admin/suspensions`, `POST /api/v1/admin/suspensions/{id}/lift`
   * `POST /api/v1/suspensions/{id}/appeal`, `POST /api/v1/appeals`
   * `POST /api/v1/admin/suspensions/{id}/appeal/decide`, `POST /api/v1/admin/appeals/{id}/decision`

6. **Textes légaux, Consentements & Exploitation / Sauvegardes (Étapes 1 & 10)** — *0 contrôleur, 0 modèle Prisma*
   * `GET /api/v1/legal/documents/{type}/latest`, `GET /api/v1/legal/documents/{type}/{version}`, `POST /api/v1/legal/documents`
   * `POST /api/v1/legal/consents`, `GET /api/v1/legal/consents/mine`
   * `GET / POST /api/v1/admin/backups`, `POST /api/v1/admin/backups/{id}/verify`
   * `GET /api/v1/admin/security-posture`

7. **Marchands, Catalogue matériel & Livreurs (`Doc Projet.docx` §5, §6.2, §7, §8 — Étapes 11 à 13 de `SUIVI_PLAN.md`)** — *0 contrôleur, 0 modèle Prisma, 0 route OpenAPI*
   * **Rôles & validation (`RoleCode`) :** ajouter `MERCHANT` (Marchand : registre de commerce, IFU, agrément/autorisation) et `COURIER` (Livreur : pièce d’identité, documents transport) + validation admin + frais d’inscription avant activation du compte.
   * **Catalogue & Commandes matériel :** gestion des boutiques et articles électriques par les marchands, recherche d’articles par les électriciens, paiement via l’application, choix libre **Retrait en boutique** ou **Livraison**, notation du marchand et du livreur par l’électricien.
   * **Livraisons :** file de courses disponibles pour les livreurs, prise en charge chez le marchand, remise à l’électricien sur chantier, suivi et clôture.
   * **Portefeuille & Frais d’inscription (`Doc Projet.docx` §8) :** alimentation du portefeuille professionnel (électricien, marchand, livreur), règlement des frais d’inscription, prélèvement automatique de la commission standard sur le portefeuille.

---

## 4. Plan d’action recommandé

1. **Côté Backend (priorité haute) :** implémenter les modules manquants des **Étapes 8, 9, 10** et **`/legal/*`** déjà contractualisés dans `contracts/openapi/openapi.json`, et trancher officiellement si **Marchands + Livreurs** entrent en v1 ou restent en Phase 2.
2. **Côté Frontend (`web/` et `admin/`) :** poursuivre la refonte **ES ASSIST** sur les pages Web restantes (`ProfilesSection`, `ServicesSection`, `LoginPage`, boutons `Retour`), puis aligner `admin/`.
