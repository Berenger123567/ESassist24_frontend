# ÉTAT D'AVANCEMENT FRONTEND — ESAssist

> **Rôle de ce fichier :** point de passation pour tout développeur IA ou humain reprenant le frontend. Il décrit ce qui est fait, ce qui est en cours et ce qui reste à faire, pour chacun des **trois clients séparément** : `web/`, `mobile/`, `admin/`.
> **Date :** 10 décembre 2026 (mis à jour : 404 corrigés, géolocalisation web/mobile, proposition contrat 11–13)
> **Nom officiel de la marque :** `ESAssist` — un seul mot, sans espace, sans accent. (Ne pas écrire « ES ASSIST » ni « ÉLECTRO ASSIST 24H » dans les nouveaux écrans.)
> **Ce fichier ne couvre PAS le backend** : voir `../backend/ETAT_AVANCEMENT_BACKEND.md`.

---

## 1. Sources de vérité (à lire avant de coder)

| Fichier | Rôle |
|---|---|
| `DOC_PROJET_ET_PLAN_DE_TRAVAIL_ES_ASSIST.md` | **Référence produit officielle** (décision du 09/12/2026) : 5 profils — Client, Électricien, Gérant de boutique (Marchand), Livreur, Administrateur. **Pas d'Évaluateur.** 4 parcours d'authentification distincts. |
| `SUIVI_PLAN.md` | Suivi des étapes 0 à 13 et journal des décisions. |
| `DECISIONS_ETAPE_3.md` | 20 décisions techniques de l'étape 3 (audit, documents, notifications). |
| `../contracts/openapi/openapi.json` | **Contrat API, version 1.2.0, 150 routes.** Source de vérité front ↔ back. Ne jamais le modifier sans accord du backend. |
| `AUDIT_COMPLET_PROJET.md` | Audit complet du 09/12/2026 (backend, frontend, écarts). |
| `DESIGN_LOGIQUE_ET_SUIVI.md` | Logique design mobile vs web. |

**Attention — documents obsolètes, ne pas suivre :**
- `ROADMAP_ET_SUIVI.md` : décrit une app Flutter/Riverpod qui n'existe pas (l'app réelle est Expo/React Native).
- `Architecture technique v2` et `Doc1_Plan_de_travail` : excluent marchands/livreurs et prévoient un évaluateur — contredits par la décision du 09/12.
- `Mission.txt` : brief de landing page ponctuel, déjà traité.

---

## 2. Règles communes aux trois frontends

- **Ne rien mélanger** : `web/`, `mobile/` et `admin/` sont trois applications distinctes. Ne pas partager d'écrans ni de logique métier entre elles. Le seul partage autorisé passe par `packages/` (`@ea/api-client`, `@ea/design-tokens`, `@ea/validation`).
- **Palette existante** : utiliser les tokens déjà en place — `web/src/styles/tokens.css`, `admin/src/styles/tokens.css`, `mobile/src/theme/tokens.ts`, `packages/design-tokens`. Aucune couleur en dur dans un écran.
- **Contrat API** : les types sont générés depuis `../contracts/openapi/openapi.json` par `npm run api:generate` (root). Ne jamais éditer `schema.d.ts` à la main. Le mock Prism (`npm run mock`, port 4010) sert de backend de développement.
- **Vérifications avant de déclarer terminé** : `npm run lint`, `npm run typecheck`, `npm test` (vitest, root) ; pour mobile : `npx tsc --noEmit`, `npx expo lint` dans `mobile/`.
- **Textes utilisateurs en français**, code en anglais (Doc2 §2.1).
- **État de chargement / vide / erreur / hors connexion** gérés sur chaque écran (Doc2 §2.5).

---

## 3. Commandes

```bash
# Racine du dépôt (workspace npm : web, admin, packages/*)
npm run mock          # backend simulé (Prism) sur :4010 — à lancer en parallèle
npm run dev:web       # web sur :5173
npm run dev:admin     # console admin sur :5174
npm run api:generate  # régénère les types depuis le contrat
npm run check:contract
npm run ci            # lint + typecheck + contrat + tests + build

# Mobile (hors workspace racine, dans mobile/)
cd mobile
npx expo start        # Expo Go / émulateur
npx expo export --platform android   # vérif build
```

### 3.1 Voir l'application sur un téléphone (sans backend réel)

Le backend n'ayant pas encore toutes les routes, on utilise le **mock Prism** (`npm run mock`, port 4010). Trois terminaux à lancer :

```bash
# Terminal 1 — mock API
npm run mock

# Terminal 2 — web (depuis la racine)
npm run dev:web -- --host        # --host expose le serveur sur le réseau local

# Terminal 3 — mobile (depuis mobile/)
cd mobile
npx expo start --lan             # ou --tunnel si le Wi-Fi bloque
```

- **Web sur téléphone** : même Wi-Fi que le PC → ouvrir `http://<IP-du-PC>:5173` sur le téléphone. L'API passe par le proxy Vite (le téléphone n'a pas besoin de joindre Prism directement).
- **Mobile sur téléphone** : installer **Expo Go** (Play Store / App Store) → scanner le QR code affiché par `expo start`. ⚠️ `mobile/.env` contient `EXPO_PUBLIC_API_URL=http://127.0.0.1:4010` : sur un téléphone physique, `127.0.0.1` désigne le téléphone lui-même — remplacer par `http://<IP-du-PC>:4010` dans `mobile/.env` et recharger (`r` dans le terminal Expo).
- **Code OTP en démo** : le mock Prism renvoie un code fictif dans sa réponse — le récupérer dans la console du terminal `npm run mock` ou via la réponse réseau.
- **Mobile sur émulateur Android** : `10.0.2.2` remplace `127.0.0.1` pour joindre le PC.

---

## 4. État par frontend

### 4.1 `web/` — Application web (React 19 + Vite + TS)

**Fait :**
- 29 pages couvrant les parcours client et électricien : auth (C-01→C-03), espace `/app`, demandes de panne, annuaire et fiche pro, missions, messagerie, devis, compte rendu, paiement, avis, réclamation, garantie, recours, abonnement, grand livre, documents, notifications, profil pro, données personnelles, légal.
- Landing page avec sections `landing/` : `LandingNavbar`, `HeroSection` (carrousel photos + recherche commune), `TrustFeatures`, `ServicesSection`, `ProfilesSection`, `HowItWorksSection`, `FaqSection`, `BottomWave`.
- Session : jeton en mémoire, CSRF en `sessionStorage`, refresh anticipé, `RequireAuth`/`SessionProvider`.
- Composants partagés : `DataError`, `Spinner`, `ZoneMap`, `ThemeToggle`, `Brand`.
- Features : `marketplace`, `messaging`, `missions`, `notifications`, `offline`, `payments`, `requests`, `session`, `theme`, `trust`.

**En cours :**
- Rien de bloquant : la refonte ESAssist est **commitée et poussée** (commits `417027e`, `667e5c1`, `b3dcc33`).

**Reste à faire :**
- [x] ~~Harmoniser le nom d'affichage~~ → **Fait (10/12)** : `ESAssist` partout (Brand, index.html, landing, pages) + logo officiel.
- [x] ~~Vérifier/terminer les boutons `Retour`~~ → **Fait (10/12)** : lien `btn--quiet` ajouté en tête des 9 pages qui n'en avaient pas (RequestDetail, NewRequest, Professionals, MissionDetail, PaymentIntent, Warranty, Documents, ProfilPro, Appeal). Les pages avec retour bas de page (ClaimDetail, ProfessionalDetail, ReviewPage, PaymentDetail) sont conformes.
- [x] ~~Liens 404 depuis la landing~~ → **Fait (10/12)** : `/app/demandes/nouvelle` → `/app/pannes/nouvelle` (HeroSection, ServicesSection). Audit complet : toutes les cibles `to=`/`navigate()` correspondent à une route déclarée.
- [x] ~~Pages orphelines post-mission~~ → **Fait (10/12)** : section « Suite de la mission » sur `MissionDetailPage` (client, statuts COMPLETED/CLOSED) donnant accès à Paiement / Avis / Garantie.
- [x] ~~Géolocalisation annuaire pro~~ → **Fait (10/12)** : `navigator.geolocation` tenté automatiquement au chargement (repli : commune du profil, puis saisie manuelle sur `ZoneMap`).
- [ ] Appliquer la charte ESAssist sur les sections landing restantes si besoin (tokens déjà en place).
- [ ] Brancher et tester chaque écran contre le **vrai backend** dès que les routes existent (aujourd'hui tout est testé sur le mock Prism).
- [ ] Étapes 11–13 (Doc Projet) : pages boutique/marchand, livreur, portefeuille et frais d'inscription — **à créer quand le contrat OpenAPI sera étendu** (le contrat actuel n'a aucune route merchant/courier). Proposition rédigée : `PROPOSITION_CONTRAT_ETAPES_11_13.md`.

### 4.2 `mobile/` — Application mobile (Expo SDK + React Native + TS)

**Fait :**
- 29 écrans : onboarding 4 slides (Client, Électricien, Boutique, Livreur), connexion `+229` avec bottom sheet WhatsApp/SMS, espace connecté `WorkspaceScreen` (bannière, recherche, grille Bento), parcours client (demandes, annuaire, missions, paiements, avis, réclamations, garanties, recours), parcours pro (dossier, demandes, missions, devis, ledger, abonnement, documents), évaluateur (`EvaluatorAssignmentsScreen`, `EvaluationFormScreen`), notifications, légal, données personnelles.
- Marque **ESAssist** + logo `assets/esassist-logo.jpg` intégrés (`Brand.tsx`).
- Session : jetons en mémoire, refresh/CSRF/device-id dans `expo-secure-store`.
- Thème : `src/theme/tokens.ts`, adaptation claire/sombre système.
- Vérifs vertes connues : `oxlint`, `expo export`, Expo Doctor.

**En cours :**
- Rien de bloquant : la refonte ESAssist est **commitée et poussée**.

**Reste à faire :**
- [x] ~~`npx tsc --noEmit` plante~~ → **Corrigé (10/12)** : 12 erreurs réelles — `absoluteFillObject` → `absoluteFill`/positionnement explicite (RN 0.88), `fonts.bodyBold` → `fonts.bodySemiBold`, écrans évaluateur orphelins enregistrés dans `RootNavigator` + `RootStackParamList`. `tsc` et `oxlint` verts.
- [x] ~~Committer le travail en cours~~ → **Fait (10/12)** : commits `feat(mobile)`, `fix(mobile)`, `fix:` géolocalisation + partage de position.
- [x] ~~`mobile/dist-web/`~~ → **supprimé (10/12)**, c'était un build régénérable.
- [x] ~~Géolocalisation annuaire~~ → **Fait (10/12)** : `ProfessionalsScreen` utilisait Cotonou en dur → désormais GPS réel (`expo-location`), repli commune du profil (`/me` + `COMMUNE_CENTERS`), repli Cotonou, bouton « Ma position ».
- [x] ~~Partage de position mission~~ → **Fait (10/12)** : `shareMissionPosition` existait dans `missions-api` mais n'était jamais appelé → bouton « Partager ma position » pro (hors CLOSED/CANCELLED) avec consentement `Alert` + permission GPS.
- [ ] **Décision produit en attente (Lot A)** : le rôle Évaluateur doit être retiré selon `DOC_PROJET_ET_PLAN_DE_TRAVAIL_ES_ASSIST.md`. Les écrans évaluateur (`EvaluatorAssignmentsScreen`, `EvaluationFormScreen`, `features/evaluator/`) devront être supprimés ou mis de côté — ne rien supprimer tant que la décision n'est pas confirmée.
- [ ] Étapes 11–13 : écrans marchand (catalogue, commandes, appel livreur), livreur (file de courses, scannage QR/code de remise), portefeuille pro — à créer après extension du contrat.
- [ ] Tester tous les écrans post-connexion contre le vrai backend (aujourd'hui mock uniquement).
- [ ] `mobile/dist-web/` (build Expo web) n'est pas suivi par git mais est linté par oxlint → ajouter à `.gitignore` ou exclure du lint pour garder la sortie propre.

### 4.3 `admin/` — Console d'administration (React 19 + Vite + TS, port 5174)

**Fait :**
- 31 pages : login A-01 (mot de passe + TOTP), enrôlement TOTP, activation invitation V-01, vérifications (file, détail, documents), grilles et résultats d'évaluation, utilisateurs, paiements, réconciliation, règles de commission, abonnements, avis signalés, réclamations, garanties, suspensions, sauvegardes, posture sécurité, logs d'audit, demandes de données.
- `RequireAuth`, `RequireRoles`, `SessionProvider`, `AdminLayout`, pages `NotFound`.
- Features : `admin` (API admin), `session`, `theme`.

**Reste à faire :**
- [x] ~~**Alignement marque**~~ → **Fait (10/12)** : logo officiel `public/images/esassist-logo.jpg` + `ESAssist` dans Brand, index.html, pages login/invitation, favicon. `BrandMark.tsx` (SVG obsolète) supprimé — inutilisé.
- [x] ~~Aligner `index.html` et les textes~~ → fait dans le même passage (aussi sur `web/` et `mobile/app.json` : nom affiché = `ESAssist`).
- [ ] Validation des dossiers **marchands et livreurs** (étapes 11–13) — pages à créer après extension du contrat.
- [ ] Délivrance des **codes de certification** service client (endpoint `POST /admin/certifications/issue` proposé dans `DOC_PROJET_ET_PLAN_DE_TRAVAIL_ES_ASSIST.md` §3 bis) — page admin à prévoir.
- [ ] Tester la console contre le vrai backend.

---

## 5. Écarts contrat ↔ frontend (à connaître)

Le contrat v1.2.0 contient **150 routes** ; le backend expose son propre OpenAPI **v1.1.0** (`backend/docs/openapi.json`, ~79 routes). Le frontend appelle **toujours les chemins du contrat v1.2.0** via le client typé généré — jamais les chemins internes du backend.

**Deux catégories d'écart :**

1. **Routes-alias « Alias catalogue » (~24)** : le contrat définit des alias lisibles (`/requests`, `/favorites`, `/professionals/{id}`, `/pro/requests`, `/missions/{id}/start`…) qui font doublon avec les routes canoniques du backend (`/service-requests`, `/professionals/favorites`, `/professionals/{id}/public`, `/service-requests/mine`, `/missions/{id}/events`…). Le backend implémente **déjà certains alias** (`/me/profile`, `/professionals/me`, `/pro/profile`, `/devices`, `/notifications/{id}/read`, `/pro/certification`, `/evaluator/*`) mais pas tous — **le backend doit implémenter les alias manquants**, sinon les appels frontend renverront 404.
2. **Modules entiers absents** (étapes 8, 9, 10 du plan) : paiements, webhooks, ledger, subscriptions, reviews, claims, warranties, suspensions, appeals, legal, backups, indicateurs — aucun contrôleur ni modèle Prisma.

**Routes prévues par `Doc Projet.docx` mais absentes du contrat** (étapes 11–13) : rôles `MERCHANT`/`COURIER`, certification par code service client, catalogue & commandes matériel, livraisons, frais d'inscription, portefeuille pro. Le contrat OpenAPI devra être étendu — **décision backend + accord des deux parties**, le frontend ne peut pas les inventer seul. Proposition rédigée et à transmettre au backend : **`PROPOSITION_CONTRAT_ETAPES_11_13.md`** (rôles, certifications `ESA-PRO-XXXX`, catalogue de routes marchand/livreur/wallet, 9 questions ouvertes).

---

## 6. Ménage effectué (10/12/2026)

- Supprimé `mobile/dist-web/` (build Expo web régénérable).
- Déplacé vers `_archives/` : `Architecture technique v2….docx` (périmé), `Mission.txt` (brief exécuté), `ROADMAP_ET_SUIVI.md` (Flutter, obsolète).
- Supprimé `web/src/components/BrandMark.tsx` et `admin/src/components/BrandMark.tsx` (code mort après passage au logo officiel).
- ~~**Reste à faire :** ~90 fichiers modifiés/non suivis~~ → **Fait (10/12)** : tout commité et poussé sur `main` par lots (mobile, web, admin, docs).

---

## 7. Prochaine étape frontend recommandée

1. ~~Commiter la refonte ESAssist~~ → **Fait** : tout est poussé sur `main`.
2. ~~Fermer les boutons `Retour` web et traiter le `tsc` mobile~~ → **Fait**.
3. ~~Corriger les 404 et brancher la géolocalisation web/mobile~~ → **Fait (10/12)**.
4. Transmettre `PROPOSITION_CONTRAT_ETAPES_11_13.md` au backend ; dès le contrat v1.3.0 publié, construire les écrans marchand, livreur et portefeuille.
5. En continu : remplacer le mock par le vrai backend au fur et à mesure que les routes arrivent (étapes 8 → 9 → 10).
