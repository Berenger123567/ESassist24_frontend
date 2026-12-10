# Logique Design & Suivi Frontend — ESAssist

> **Nom officiel retenu :** `ESAssist` (anciennement *ÉLECTRO ASSIST 24H* dans les documents de cadrage initiaux)  
> **Dernière mise à jour :** 9 décembre 2026  
> **Sources produit :** `Doc Projet.docx`, `SUIVI_PLAN.md`, `DECISIONS_ETAPE_3.md`

---

## 1. Vision Produit & Acteurs de la Plateforme

**ESAssist** est une **plateforme multi-acteurs de mise en relation et de services à la demande dans le secteur de l’électricité au Bénin** (pas un SaaS).  
D’après `Doc Projet.docx`, la chaîne complète réunit **4 acteurs principaux** (+ supervision) :

1. **Client / Utilisateur** : exprime sa panne ou son besoin, repère un électricien vérifié dans sa zone, valide le devis, suit l’intervention en direct (code d’arrivée), paie (Mobile Money) et note l’artisan.
2. **Électricien (Pro)** : intervient chez les clients, gère son dossier de certification, achète du matériel auprès de marchands référencés, suit ses missions et revenus.
3. **Marchand / Quincaillerie** : présente et vend des articles électriques certifiés aux électriciens.
4. **Livreur** : récupère les articles chez les marchands et les livre aux électriciens sur chantier.
5. **Administrateur & Évaluateur technique** : contrôle des dossiers, évaluation pratique terrain et supervision (`admin/`).

---

## 2. Règle stricte : Mobile vs Web

Ne jamais mélanger la logique d’une landing page Web avec celle de l’application Mobile :

### A. Application Mobile (`mobile/` — Expo / React Native)
* **Accueil public (`HomeScreen.tsx`)** : **Onboarding pur en 3 écrans** (pas de page scrollable type site web) :
  * Bouton **« Passer »** en haut à droite à tout moment → redirige vers `Connexion` (`PhoneScreen`).
  * **Slide 1 (Client)** : cliente satisfaite, dépannage rapide et suivi en direct.
  * **Slide 2 (Électricien)** : électricien certifié au travail sur tableau électrique, sécurité & devis validé.
  * **Slide 3 (Marchands & Livreurs)** : matériel certifié commandé chez un marchand et livré sur chantier par un livreur.
  * Bouton **« Suivant »** sur les slides 1 & 2, puis **« S’inscrire »** sur le slide 3.
* **Connexion (`PhoneScreen.tsx`)** : champ téléphone unique (`🇧🇯 +229` + bouton effacer), bouton **« Suivant »**, puis **tiroir du bas (bottom sheet)** pour choisir **WhatsApp** ou **SMS**.
* **Espace connecté (`WorkspaceScreen.tsx`)** : accueil orienté action (bannière dynamique, barre de recherche directe *« Quelle panne ou quel besoin ? »*, grille Bento des services, raccourcis vers Demandes, Électriciens, Missions, Espace Pro).

### B. Site Web (`web/` — React + Vite + TypeScript)
* **Page d’accueil (`HomePage.tsx` + `components/landing/`)** : vraie landing page scrollable avec **Section Héros dynamique** (média fluide / photo / vidéo, jeu de couleurs fort `#06245C` + `#F5C62D` + `#FFFFFF`), **Grille Bento des services**, présentation des profils (Client, Électricien, Marchand, Livreur), réassurance et appel à l’action.

---

## 3. État d’avancement

| Brique | État | Détail |
|---|---|---|
| **Mobile — Marque (`Brand.tsx`)** | ✅ Fait | Nom mis à jour vers **ESAssist** + logo officiel intégré (`mobile/assets/esassist-logo.jpg`, copié aussi dans `web/public/images/esassist-logo.jpg`). |
| **Mobile — Onboarding (`HomeScreen.tsx`)** | ✅ Fait | 4 slides plein écran 9:16 avec vraies photos (`mobile/assets/onboarding/` : Client, Électricien, Boutique matériel, Livreur), bouton **Passer**, **Suivant** → **S’inscrire**, adaptation auto au thème système sans icône manuelle. |
| **Mobile — Connexion (`PhoneScreen.tsx`)** | ✅ Fait | Champ `+229` épuré + Bottom Sheet WhatsApp / SMS. |
| **Mobile — Espace (`WorkspaceScreen.tsx`)** | ✅ Fait | Héros dynamique avec vraies photos + dégradé bleu nuit, recherche directe, grille Bento services et accès rapides adaptatifs. |
| **Web — Landing & Portail (`web/`)** | ⬜ À faire | Appliquer la logique Héros média fluide + Bento + présentation des 4 acteurs sous le nom **ESAssist**. |
| **Admin (`admin/`)** | ⬜ En attente | Alignement visuel ultérieur sur la charte **ESAssist**. |

---

## 4. Prochaine étape recommandée

1. Valider le rendu Mobile sur `http://localhost:8081` (ou Expo Go).
2. Passer à **`web/`** (`HomePage.tsx`, `LandingNavbar.tsx`, `HeroSection.tsx`, `ServicesSection.tsx`, `ProfilesSection.tsx`) pour créer la **section Héros dynamique (photo/vidéo/défilement)** et présenter clairement les 4 acteurs **ESAssist** (Client, Électricien, Marchand, Livreur).
