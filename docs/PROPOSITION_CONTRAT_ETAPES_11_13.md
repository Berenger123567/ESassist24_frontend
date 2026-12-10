# Proposition d'extension du contrat OpenAPI — Étapes 11 à 13

> **Statut :** proposition frontend → en attente d'accord du développeur backend.
> **Référence produit :** `docs/DOC_PROJET_ET_PLAN_DE_TRAVAIL_ES_ASSIST.md` (décision du 09/12/2026), `docs/SUIVI_PLAN.md` (étapes 11, 12, 13).
> **Contrat actuel :** `contracts/openapi/openapi.json` v1.2.0 — aucune route marchand, livreur, catalogue, livraison ou portefeuille pro n'y figure.
> **Règle :** une modification du contrat exige l'accord des deux développeurs (Doc2). Ce document est la base de discussion ; rien n'est figé tant que le backend n'a pas répondu.

---

## 1. Contexte et constats

Le frontend a déjà construit les écrans des étapes 0 à 10 contre le mock Prism. Pour les étapes 11–13, **tout est à créer** : rôles, modèles, routes, écrans. Ce document propose :

- les **rôles** à ajouter au contrat et à Prisma ;
- les **grands parcours** (inscription certifiée, boutique → commande → livraison → paiement) ;
- un **catalogue de routes** proposé, nommé selon les conventions existantes du contrat (`/api/v1/...`, alias catalogue en plus du canonique quand utile) ;
- les **schémas** principaux ;
- les **questions ouvertes** à trancher ensemble avant implémentation.

### Écart avec la décision produit

| Sujet | Décision produit (09/12) | Contrat v1.2.0 aujourd'hui |
|---|---|---|
| Rôles | 5 profils : CLIENT, ÉLECTRICIAN (PROFESSIONAL), MERCHANT, COURIER, ADMIN | `CLIENT`, `PROFESSIONAL`, `EVALUATOR`, `ADMIN` |
| Évaluateur | **Supprimé** (Lot A) | Encore présent (6 références) |
| Certification | Code service client `ESA-PRO-XXXX` par rôle | Inexistante |
| Boutique / livreur | CRUD boutique, catalogue, commandes, file de livraisons, scannage | Inexistant |
| Portefeuille | Frais d'inscription + commission à l'activation | Inexistant (ledger/payments = étape 8) |

---

## 2. Rôles et enumérations

### 2.1 `RoleCode` proposé

```yaml
enum: [CLIENT, PROFESSIONAL, MERCHANT, COURIER, ADMIN]
```

- `EVALUATOR` : à **retirer** (Lot A). Le frontend mobile/admin contient encore des écrans évaluateur qui seront supprimés une fois la décision confirmée.
- `PROFESSIONAL` = l'électricien (terminologie contrat actuelle conservée pour ne pas casser l'existant).
- `MERCHANT` = gérant de boutique.
- `COURIER` = livreur.

### 2.2 Parcours d'authentification (4 flux distincts)

Le contrat actuel a un seul flux OTP (`/auth/otp/request|verify`) puis `/auth/pro/...`. Proposition :

- **Client** : flux OTP actuel inchangé.
- **PROFESSIONAL / MERCHANT / COURIER** : parcours par étapes — OTP → choix du rôle → étapes métier → **vérification du code de certification** → dossier `PENDING` → validation admin → `VERIFIED`/`CERTIFIED`.
- Chaque rôle a son propre endpoint de soumission de dossier (ex. `POST /api/v1/pro/profile` existe déjà pour PROFESSIONAL ; proposer `POST /api/v1/merchant/profile`, `POST /api/v1/courier/profile`).

---

## 3. Certification par le service client (`ESA-PRO-XXXX`)

### 3.1 Modèle `CertificationGrant` proposé

```yaml
CertificationGrant:
  type: object
  required: [id, role, code, status, expiresAt, createdAt]
  properties:
    id: { type: string, format: uuid }
    role: { type: string, enum: [PROFESSIONAL, MERCHANT, COURIER] }
    phone: { type: string, description: "Numéro associé, en E.164" }
    code: { type: string, example: "ESA-PRO-7K2Q" }
    issuedByAdminId: { type: string, format: uuid }
    status: { type: string, enum: [ISSUED, USED, REVOKED] }
    expiresAt: { type: string, format: date-time }
    usedAt: { type: string, format: date-time, nullable: true }
    createdAt: { type: string, format: date-time }
```

### 3.2 Routes proposées

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| `POST` | `/api/v1/admin/certifications/issue` | ADMIN | Délivre un code après entretien/formation. Body : `{ role, phone, expiresInDays? }`. Retourne le `CertificationGrant`. |
| `GET` | `/api/v1/admin/certifications` | ADMIN | Liste les codes émis (filtres : role, status). |
| `POST` | `/api/v1/admin/certifications/{id}/revoke` | ADMIN | Révoque un code non utilisé. |
| `POST` | `/api/v1/auth/certifications/verify` | public (session OTP) | Vérifie un code pour un rôle : `{ role, code, phone }` → `{ valid, grantId }`. Consommé (`USED`) à la vérification réussie ou à la soumission du dossier — **à trancher**. |

Alias catalogue possibles : `POST /api/v1/certifications/verify`.

---

## 4. Espace Marchand (Boutique)

### 4.1 Profil boutique

```yaml
MerchantProfile:
  required: [id, shopName, zoneIds, status, createdAt]
  properties:
    id: { type: string, format: uuid }
    shopName: { type: string }
    description: { type: string, nullable: true }
    phone: { type: string }
    addressHint: { type: string, description: "Adresse approximative, jamais exacte" }
    zoneIds: { type: array, items: { type: string, format: uuid } }
    openingHours: { type: string, nullable: true }
    status: { type: string, enum: [PENDING, VERIFIED, SUSPENDED, REJECTED] }
```

### 4.2 Catalogue

```yaml
CatalogItem:
  required: [id, merchantId, name, priceCents, stockQuantity, status]
  properties:
    id: { type: string, format: uuid }
    merchantId: { type: string, format: uuid }
    name: { type: string }
    description: { type: string, nullable: true }
    category: { type: string, enum: [CABLE, CONDUIT, DISJONCTEUR, ECLAIRAGE, OUTILLAGE, AUTRE] }
    priceCents: { type: integer, format: int64 }
    stockQuantity: { type: integer }
    photoDocumentId: { type: string, format: uuid, nullable: true }
    status: { type: string, enum: [ACTIVE, ARCHIVED] }
```

### 4.3 Routes proposées

**Côté marchand :**

| Méthode | Route | Description |
|---|---|---|
| `GET/POST` | `/api/v1/merchant/profile` | Lire / créer sa fiche boutique |
| `PATCH` | `/api/v1/merchant/profile` | Mettre à jour (hors statut) |
| `GET` | `/api/v1/merchant/catalog` | Lister son catalogue (paginé) |
| `POST` | `/api/v1/merchant/catalog` | Ajouter un article |
| `PATCH/DELETE` | `/api/v1/merchant/catalog/{id}` | Modifier / archiver un article |
| `GET` | `/api/v1/merchant/orders` | Commandes reçues (filtres statut) |
| `PATCH` | `/api/v1/merchant/orders/{id}` | Accepter / préparer / expédier |
| `POST` | `/api/v1/merchant/orders/{id}/shipments` | Créer une expédition → assigne un livreur ou laisse en file |

**Côté électricien (PROFESSIONAL) :**

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/v1/merchant/catalog/search` | Catalogue public par zone/spécialité, paginé |
| `POST` | `/api/v1/orders` | Commander du matériel `{ items: [{catalogItemId, quantity}], deliveryAddressHint }` |
| `GET` | `/api/v1/orders` | Mes commandes (historique, suivi) |
| `GET` | `/api/v1/orders/{id}` | Détail + statut livraison |

---

## 5. Espace Livreur (COURIER)

### 5.1 Profil livreur

```yaml
CourierProfile:
  required: [id, vehicleType, zoneIds, status, createdAt]
  properties:
    id: { type: string, format: uuid }
    vehicleType: { type: string, enum: [MOTO, VELO, VOITURE, TRIKE] }
    plateNumber: { type: string, nullable: true }
    zoneIds: { type: array, items: { type: string, format: uuid } }
    status: { type: string, enum: [PENDING, VERIFIED, SUSPENDED, REJECTED] }
```

### 5.2 Livraison — machine à états proposée

```
PENDING_ASSIGNMENT → ASSIGNED → PICKED_UP → IN_TRANSIT → DELIVERED
                     ↘ CANCELLED (par marchand, livreur ou admin)
```

Le **scannage** = validation par code à usage unique (même mécanisme que le code d'arrivée des missions) :

- `pickupCode` généré par le marchand à la remise du colis → le livreur le scanne/saisit au retrait boutique ;
- `deliveryCode` généré par l'électricien à la réception → le livreur le scanne/saisit à la remise.

### 5.3 Routes proposées

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| `GET/PATCH` | `/api/v1/courier/profile` | COURIER | Fiche livreur + zones |
| `GET` | `/api/v1/courier/deliveries/available` | COURIER | File des livraisons en attente d'assignation (par zone) |
| `POST` | `/api/v1/courier/deliveries/{id}/accept` | COURIER | Prendre une course |
| `POST` | `/api/v1/courier/deliveries/{id}/pickup-code` | MERCHANT | Génère le code de retrait |
| `POST` | `/api/v1/courier/deliveries/{id}/pickup` | COURIER | `{ code }` → passage `PICKED_UP` |
| `POST` | `/api/v1/courier/deliveries/{id}/delivery-code` | PROFESSIONAL | Génère le code de remise (ou par le client final selon flux) |
| `POST` | `/api/v1/courier/deliveries/{id}/deliver` | COURIER | `{ code }` → passage `DELIVERED` |
| `GET` | `/api/v1/courier/deliveries` | COURIER | Mes courses (actives + historique) |
| `POST` | `/api/v1/courier/deliveries/{id}/position` | COURIER | Position temps réel (suivi par le marchand/électricien) — réutilise le pattern missions `{id}/positions` |

```yaml
Delivery:
  required: [id, orderId, courierProfileId, status, createdAt]
  properties:
    id: { type: string, format: uuid }
    orderId: { type: string, format: uuid }
    courierProfileId: { type: string, format: uuid, nullable: true }
    status: { type: string, enum: [PENDING_ASSIGNMENT, ASSIGNED, PICKED_UP, IN_TRANSIT, DELIVERED, CANCELLED] }
    pickupCodeHash: { type: string, description: "Jamais le code en clair" }
    deliveryCodeHash: { type: string }
    pickedUpAt / deliveredAt / cancelledAt: { type: string, format: date-time, nullable: true }
```

---

## 6. Portefeuille pro, frais d'inscription et commission (étape 13)

### 6.1 Règles produit rappelées

- À la validation admin (`VERIFIED`/`CERTIFIED`), le backend **crée le portefeuille** du professionnel et **enregistre les frais d'inscription**.
- Une **commission standard** s'applique sur les missions payées et/ou les commandes matériel — taux et assiette **à trancher** (questions §8).
- Le ledger existe déjà côté contrat (étape 8 : `/api/v1/ledger/...`) — le portefeuille pro doit s'appuyer dessus, pas créer un second grand livre.

### 6.2 Routes proposées

| Méthode | Route | Rôle | Description |
|---|---|---|---|
| `GET` | `/api/v1/pro/wallet` | PROFESSIONAL, MERCHANT, COURIER | Solde + devises `{ balanceCents, currency: "XOF", pendingCents }` |
| `GET` | `/api/v1/pro/wallet/ledger` | idem | Écritures paginées (réutilise le schéma Ledger existant) |
| `POST` | `/api/v1/pro/wallet/topup-intent` | idem | Intent de recharge Mobile Money (même pattern que `payments/intents`) |
| `GET` | `/api/v1/admin/wallets` | ADMIN | Portefeuilles des pros, filtres |
| `POST` | `/api/v1/admin/wallets/{id}/adjust` | ADMIN | Ajustement manuel tracé ( motif obligatoire, audit ) |
| `GET` | `/api/v1/admin/commissions` | ADMIN | Règles de commission configurables |
| `PATCH` | `/api/v1/admin/commissions/{id}` | ADMIN | Modifier un taux (versionné, jamais destructif) |

### 6.3 Écritures ledger attendues

| Événement | Débit | Crédit |
|---|---|---|
| Frais d'inscription (à l'activation) | Portefeuille pro | Compte ESAssist (produit) |
| Commission sur mission payée | Portefeuille pro ou retenue à la source | Compte commission ESAssist |
| Vente matériel (marchand) | Portefeuille électricien | Portefeuille marchand (moins commission) |
| Livraison (livreur) | Portefeuille marchand/ESAssist | Portefeuille livreur (moins commission) |

---

## 7. Côté Admin (à ajouter au contrat)

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/v1/admin/merchants` / `PATCH /{id}` | Valider/refuser des boutiques |
| `GET` | `/api/v1/admin/couriers` / `PATCH /{id}` | Valider/refuser des livreurs |
| `GET` | `/api/v1/admin/deliveries` | Suivi des livraisons, litiges |
| `GET` | `/api/v1/admin/orders` | Commandes matériel, litiges |
| `POST` | `/api/v1/admin/catalog/{id}/moderate` | Retirer un article signalé |

Toutes ces routes suivent les conventions admin existantes (guard ADMIN, audit log obligatoire — cf. `DECISIONS_ETAPE_3.md`).

---

## 8. Questions ouvertes à trancher avec le backend

1. **Évaluateur** : confirmation du retrait définitif de `EVALUATOR` (Lot A) ? Les écrans mobile/admin seront supprimés côté frontend.
2. **Consommation du code de certification** : `USED` dès la vérification, ou à la soumission du dossier ? Expiration par défaut (proposition : 30 jours) ?
3. **Qui paie la livraison** : le marchand, l'électricien, ou partagé ? La commission livreur est-elle incluse dans le prix affiché ?
4. **Taux de commission** : un taux unique par rôle ou par type d'opération ? À configurer en base (proposition) ou en constante ?
5. **Paiement des commandes matériel** : Mobile Money direct vers le portefeuille marchand, ou via le wallet ESAssist avec commission prélevée ? (impacte le schéma `payments`).
6. **Livraison vers le client final** : le flux « client commande du matériel sans électricien » existe-t-il en v1, ou uniquement électricien → boutique → livreur ?
7. **Temps réel livraisons** : WebSocket comme les missions, ou polling suffit en v1 ?
8. **Catalogue** : photos d'articles via le système `documents/upload-url` existant ?
9. **Numéro de téléphone des rôles pro** : un pro peut-il cumuler CLIENT + un rôle pro sur le même compte (le contrat actuel sépare `roles[]`) ?

---

## 9. Plan de livraison proposé (côté contrat, puis backend, puis frontend)

| Ordre | Livrable | Contenu |
|---|---|---|
| 1 | Contrat v1.3.0 | Rôles MERCHANT/COURIER, retrait EVALUATOR, certifications, merchant/catalog/orders, courier/deliveries, wallet pro |
| 2 | Backend étape 11 | Profils marchand, catalogue, commandes, validation admin |
| 3 | Backend étape 12 | Profils livreur, livraisons, scannage, positions |
| 4 | Backend étape 13 | Portefeuille pro, frais d'inscription, commissions, ajustements admin |
| 5 | Frontend | Écrans web/mobile/admin correspondants (le front est prêt à itérer vite une fois le mock à jour) |

> **Note frontend :** une fois le contrat v1.3.0 publié, le frontend régénère `packages/api-client` et le mock Prism, puis construit les écrans. Aucune donnée fictive ne sera introduite : tout passera par le contrat.
