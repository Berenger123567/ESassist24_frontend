# Document de Projet & Plan de Travail — ES ASSIST

> **Statut :** Document de référence officiel (version validée le 9 décembre 2026)  
> **Plateformes :** Application Mobile (Android & iOS — React Native / Expo) + Application Web (React / Vite) + Console Administration (`admin/`) + API Backend (`backend/` — NestJS / Prisma).

---

## 1. Vision & Périmètre du Projet

**ES ASSIST** est une plateforme web et mobile de mise en relation et de services dans le secteur de l’électricité (dépannage à domicile, matériel électrique et livraison), opérant au Bénin.

### Les 5 profils exacts de la plateforme
> **Règle importante :** Il n’y a **PAS** de rôle Évaluateur dans ES ASSIST. Toute la validation des comptes professionnels est assurée par l’**Administrateur** (sur la base des certifications et pièces justificatives).

| # | Profil | Rôle principal | Ce qu’il voit / Ce à quoi il a accès |
|---|---|---|---|
| 1 | **Client** | Demande un dépannage électrique dans sa zone (géolocalisation). | Voit **uniquement les électriciens** (Web & Mobile). Ne voit ni les boutiques, ni les livreurs. |
| 2 | **Électricien** | Réalise les dépannages chez les clients et achète son matériel. | Voit les demandes clients de sa zone **+** a accès aux **boutiques** pour acheter et payer son matériel. |
| 3 | **Gérant de boutique (Marchand)** | Vend des articles électriques aux électriciens. | Gère son catalogue et ses commandes **+** a accès aux **livreurs** pour expédier les commandes. |
| 4 | **Livreur** | Récupère le matériel en boutique et le livre à l’électricien. | Reçoit les courses des boutiques, effectue le **scannage** (QR / code de remise) et valide la livraison. |
| 5 | **Administrateur** | Supervise et sécurise la plateforme. | Valide ou refuse les comptes (certification électricien, pièces boutique, pièces livreur), suit les commissions et litiges. |

---

## 2. Architecture d’Authentification : 4 Parcours Distincts

Chaque acteur terrain dispose de **sa propre page / son propre parcours d’authentification et d’inscription** (sur Mobile comme sur Web) :

### 1. Client (utilisateur lambda)
* **Connexion / Inscription simple par OTP téléphone** (`+229`, SMS ou WhatsApp).
* **S’il a déjà un compte :** connexion directe par code OTP, sans repasser par l’inscription.
* **S’il est nouveau :** saisie rapide du profil + localisation/zone.

### 2. Électricien (parcours par étapes avec certification délivrée par la plateforme)
* **Obtention de la certification via le Service Client :** pour créer et activer un compte électricien, le professionnel doit **contacter le service client de la plateforme** (après vérification de ses compétences / formation en ligne). Le service client / administrateur lui délivre une **certification officielle** (numéro/code de certification unique).
* **Inscription par étapes :**
  1. Identité & numéro de téléphone (OTP).
  2. Spécialités & zone d’intervention (géolocalisation).
  3. **Saisie / dépôt de la certification délivrée par le service client** (+ pièces justificatives).
  4. Validation par l’**Administrateur** et activation du portefeuille.

### 3. Gérant de boutique / Marchand (parcours par étapes)
* **Accès sur certification / validation plateforme :** le gérant contacte le service client pour faire enregistrer sa boutique et obtenir son habilitation.
* **Inscription par étapes :**
  1. Identité du gérant & téléphone (OTP).
  2. Informations de la boutique (nom, localisation GPS, horaires).
  3. Documents d’autorisation commerciale (registre de commerce / IFU / agrément) + référence certification service client.
  4. Validation par l’**Administrateur**.

### 4. Livreur (parcours par étapes)
* **Accès sur certification / validation plateforme :** le livreur contacte le service client pour vérification d’identité et de son moyen de transport.
* **Inscription par étapes :**
  1. Identité & téléphone (OTP).
  2. Zone de couverture & moyen de transport.
  3. Pièce d’identité, documents véhicule + référence certification service client.
  4. Activation de la fonction **scannage** (remise/réception de colis) après validation par l’**Administrateur**.

### 5. Administrateur
* Connexion sécurisée dédiée (`admin/`) par identifiants + double authentification (TOTP).

---

## 3. Flux Métier & Chaîne de Valeur

```text
[Client] ──(Localisation + Panne)──▶ [Électricien]
                                          │
                                  (Achète & paie matériel)
                                          ▼
                                     [Boutique]
                                          │
                                  (Appelle un livreur)
                                          ▼
                                      [Livreur] ──(Scannage & livraison)──▶ [Électricien]
```

1. **Parcours Client → Électricien (modèle VTC appliqué à l’électricité / énergie) :**
   - **Géolocalisation temps réel :** le client ouvre l’application, sa position GPS est détectée et il voit sur la carte les **électriciens** disponibles et certifiés dans sa zone (exactement comme un VTC type Yango/Uber).
   - **Mise en relation & suivi en direct :** il décrit sa panne, reçoit/choisit un électricien, suit son déplacement en direct sur la carte (ETA + trajet), valide son arrivée via un code PIN, accepte le devis, paie (Mobile Money) et note l’intervention.
   - **Cloisonnement :** le client ne voit **que** les électriciens (jamais les boutiques ni les livreurs).
2. **Parcours Électricien → Boutique → Livreur :**
   - L’électricien accède aux **boutiques de matériel électrique** pour commander et payer ses fournitures.
   - La boutique prépare la commande et fait appel à un **livreur** (ou retrait sur place).
   - Le livreur récupère le colis en boutique, effectue un **scannage** de prise en charge puis un **scannage** de remise à l’électricien.

---

## 3 bis. Ce qui doit se passer en arrière-plan (Spécification pour le Backend)

### A. Cycle de vie de la Certification par le Service Client (`Électricien`, `Boutique`, `Livreur`)
1. **Prise de contact / Demande :** le futur professionnel contacte le service client ES ASSIST (ou soumet une pré-demande depuis l’écran d’inscription).
2. **Contrôle & Génération côté Backend (Admin / Service Client) :**
   - Modèle proposé : `CertificationGrant` (champs : `id`, `role` [`ELECTRICIAN` | `MERCHANT` | `COURIER`], `phone`, `code` unique type `ESA-PRO-XXXX`, `issuedByAdminId`, `status` [`ISSUED` | `USED` | `REVOKED`], `expiresAt`).
   - Endpoint Admin : `POST /api/v1/admin/certifications/issue` (délivre un code/certificat officiel après entretien ou formation).
3. **Vérification lors de l’inscription :**
   - Lors de l’étape de certification sur Mobile/Web, le backend vérifie que le code/certificat correspond au rôle et au numéro (`POST /api/v1/auth/pro/verify-certification`), puis passe le dossier en `PENDING` pour validation finale par l’Administrateur.
4. **Activation & Portefeuille :**
   - Dès que l’Administrateur valide le dossier (`VERIFIED` / `CERTIFIED`), le backend crée/active le **portefeuille électronique** du professionnel et enregistre les frais d’inscription.

### B. Géolocalisation VTC & Temps réel (`Client ↔ Électricien`)
- **Disponibilité & Position :** les électriciens en ligne envoient périodiquement leur position GPS (`PATCH /api/v1/pro/availability` + coordonnées) stockée/indexée (PostGIS / Redis Geo).
- **Recherche par rayon :** `GET /api/v1/professionals/search` retourne les électriciens certifiés et disponibles dans le rayon du client (distance, ETA estimée, note).
- **Suivi de mission en direct :** WebSocket (`socket.io`) + `POST /api/v1/missions/{id}/positions` diffusent la position de l’électricien au client jusqu’à l’arrivée et la saisie du code PIN.

---

## 4. Plan de Travail Mis à Jour (Frontend & Backend)

### Lot A — Nettoyage & Alignement des Rôles (Priorité 1)
* **Backend & OpenAPI :**
  * Supprimer/déprécier le rôle `EVALUATOR` et les écrans/routes d’évaluateur terrain.
  * Ajouter les rôles `MERCHANT` (Boutique) et `COURIER` (Livreur) dans `RoleCode` et Prisma.
  * Ajouter le modèle de **Certification en ligne / soumission de certification** pour l’inscription Électricien.
* **Frontend (`web/`, `mobile/`, `admin/`) :**
  * Retirer les écrans Évaluateur (`EvaluatorAssignments`, `EvaluationForm`, etc.).
  * Garantir que le **Client** ne voit **que** les électriciens dans son espace.

### Lot B — Les 4 Pages d’Authentification Distinctes (Priorité 2)
* **Mobile (`mobile/`) & Web (`web/`) :**
  * **Client :** connexion OTP directe (distinction nouveau compte vs compte existant).
  * **Électricien :** inscription multi-étapes incluant la formation/certification.
  * **Boutique :** inscription multi-étapes (infos boutique + localisation + documents).
  * **Livreur :** inscription multi-étapes (véhicule + pièces + zone).

### Lot C — Espaces & Parcours Métier Manquants (Priorité 3)
* **Backend + Frontend :**
  * **Boutiques (Marchands) :** CRUD boutique, catalogue articles électriques, commandes reçues, appel aux livreurs.
  * **Livreurs :** file de livraisons disponibles, module de **scannage QR/code** (retrait boutique + remise électricien), suivi statut.
  * **Portefeuille, Paiements, Commissions, Avis, Réclamations :** implémentation côté Backend des routes déjà prévues dans OpenAPI (voir `AUDIT_COMPLET_PROJET.md`).
  * **Admin (`admin/`) :** validation des certifications électriciens, validation des dossiers boutiques & livreurs.

### Lot D — Finitions UI/UX ES ASSIST (En cours)
* **Mobile (`mobile/`) :** Onboarding plein écran 9:16 terminé ✅ ; adaptation des 4 écrans d’auth puis des espaces Client / Électricien / Boutique / Livreur.
* **Web (`web/`) :** Brand **ES ASSIST** + Héros dynamique faits ✅ ; reste `ProfilesSection`, `ServicesSection`, les 4 pages d’auth et les boutons `Retour` sur toutes les pages.
