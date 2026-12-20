# StrayShield — System Architecture: Winter Stray Relief & Resource Dispatch Engine

## 1. System Overview

**StrayShield** is a real-time, event-driven coordination and logistics platform connecting community donors, field volunteers, animal shelters, and verified local veterinarians for winter stray relief and resource dispatch. The system synchronizes live supply inventories, active cold-weather stray rescue tickets, and volunteer delivery bundles with atomic concurrency controls and server-side privacy safeguards.

### Core Capabilities
- **Platform Landing & Role Onboarding:** Opens on a concise Home / Landing Page (`/`) introducing StrayShield's winter relief mission, explaining the four-step rescue and supply loop, displaying high-level public stats (active deficits and open neighborhood incidents), and routing users into role-specific workspaces.
- **Demand-Driven Supply Routing:** Collection points and shelters publish exact resource deficits (winter blankets, jute coats, dry kibble, sealed basic first-aid kits). Donors pledge specific quantities, and StrayShield's algorithmic engine calculates priority-weighted supply splits before volunteers claim delivery bundles.
- **Actionable Stray Incident Tickets:** Citizens log cold-exposed, starving, or injured strays as structured incident tickets containing photos, severity classifications, and geohashed coordinates.
- **Concurrency-Safe Claiming & Lease Recovery:** Enforces atomic database locking on rescue tickets and supply bundles to prevent duplicate dispatches, paired with time-bounded claim leases to recover from abandoned assignments.
- **Proximity-Based Veterinary Triage:** Enables verified veterinarians to filter active medical emergencies by geographic radius, claim critical cases, and coordinate treatment.
- **Tiered Location Privacy & Supply Guardrails:** Masks exact street coordinates behind fuzzed neighborhood zones until an authorized responder atomically claims the ticket, and restricts medical supplies to verified shelter wishlists.

---

## 2. High-Level Architecture

```text
[ StrayShield Next.js / React Client (AWS Amplify Hosting) ]
   │  • Home / Landing Page (/) — Platform overview, loop guide & role entry cards
   │  • App Routes: /map | /report | /donate | /responder | /shelter
   │  • Leaflet.js + OpenStreetMap (spatial visualization on /map)
   │
   ├── Auth (JWT) ──► [ Amazon Cognito User Pool ]
   │                   • Groups: CITIZEN, VOLUNTEER, SHELTER, VET
   │                   • Pre-Sign-Up Lambda validates vetLicenseId format
   │
   ├── Media ───────► [ Amazon S3 ]
   │                   • Short-lived presigned PUT URLs for incident photos
   │
   └── REST API ────► [ Amazon API Gateway (HTTP API) ]
                           │
                           ▼
                    [ AWS Lambda Services (Plain Node.js — nodejs22.x ESM) ]
                    ├── ticket-service      (Presign URLs, ticket lifecycle, geohash query, atomic claim)
                    ├── dispatch-service    (Weighted Allocation Engine, TransactWriteCommand)
                    ├── shelter-service     (Inventory ledger & deficit management)
                    └── stream-processor    (DynamoDB Streams -> detour & alert evaluation)
                           │
                           ▼
                    [ Amazon DynamoDB ]
                    ├── RescueTickets
                    ├── SheltersAndStock    (Streams enabled: NEW_AND_OLD_IMAGES)
                    └── DispatchBundles
                           │
                     DynamoDB Streams
                           │
                           ▼
                    [ Amazon SNS ] (Push/SMS/Email alerts for critical medical & detour events)
```

### Component Responsibilities

| Layer | Service / Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | Next.js, TypeScript, Tailwind CSS, Leaflet.js, AWS Amplify | Home / Landing Page overview, role-scoped StrayShield UI, interactive spatial map, real-time status banners, and client-side state management. |
| **Identity & Auth** | Amazon Cognito | JWT-based authentication, role-group enforcement, and Pre-Sign-Up validation for veterinary credentials. |
| **API Layer** | Amazon API Gateway (HTTP API) | JWT authorizer validation, request routing, and CORS enforcement. |
| **Compute** | AWS Lambda (Plain Node.js, `nodejs22.x` ESM) | Stateless zero-build JavaScript services handling geohash filtering, allocation scoring, conditional writes, runtime payload validation, and stream events. |
| **Persistence** | Amazon DynamoDB | Low-latency operational state storage, conditional concurrency control, ACID transactions, and change data capture via Streams. |
| **Object Storage** | Amazon S3 | Decoupled storage for uploaded incident photographs accessed via presigned URLs. |
| **Messaging** | Amazon SNS | Asynchronous dispatch notifications for high-severity veterinary tickets and mid-route detour proposals. |

---

## 3. Frontend Structure & Landing Page

StrayShield uses a light-mode operational aesthetic with soft off-white surfaces, slate typography, and subtle border radii (`<= 8px`), avoiding pure white (`#FFFFFF`) or pure black (`#000000`).

| Route | View | Purpose |
| :--- | :--- | :--- |
| `/` | **Home / Landing Page** | Concise overview of StrayShield, problem statement, 4-step workflow summary (Report -> Allocate -> Claim -> Handoff), high-level live counts pulled from public masked endpoints (`GET /tickets`, `GET /shelters/inventory`), and direct navigation cards for Citizens/Donors, Volunteers, Shelters, and Verified Vets. |
| `/map` | **Live Dispatch Map** | Interactive Leaflet.js map displaying fuzzed stray incident zones, active shelter pins, and live deficit filters. |
| `/report` | **Report Stray Ticket** | Structured winter emergency submission form with direct S3 photo upload, severity tags, and GPS pin drop. |
| `/donate` | **Smart Allocation UI** | Supply pledge calculator powered by the Weighted Allocation Engine with split preview and atomic commit confirmation. |
| `/responder` | **Responder & Vet Console** | Active claimed tickets and delivery bundles, veterinary medical triage filter, and non-destructive mid-route detour banners. |
| `/shelter` | **Shelter Stock Console** | Itemized winter inventory ledger allowing shelter coordinators to update deficits and escalate urgency to `CRITICAL`. |

---

## 4. Data Model (Amazon DynamoDB)

StrayShield's persistence layer uses three decoupled tables separated by entity lifecycle and query access patterns to reduce hot-partition risk and maintain clear operational boundaries.

### Table 1: `RescueTickets`
Tracks individual stray animal incident reports and responder assignments.
- **Primary Key:** `PK = ticketId` (String, UUID via `crypto.randomUUID()`)
- **GSI 1 (`GeohashIndex`):** `PK = geohash5` (String, ~4.9 km × 4.9 km cell), `SK = createdAt` (ISO-8601 String)
- **GSI 2 (`VolunteerIndex`):** `PK = assignedVolunteerId` (String), `SK = updatedAt` (ISO-8601 String)
- **Attributes:**
  - `status`: `OPEN` | `CLAIMED` | `EN_ROUTE` | `RESOLVED` | `EXPIRED` | `CANCELLED`
  - `severity`: `COLD_EXPOSURE` | `HUNGER` | `INJURY_CRITICAL`
  - `needsVet`: Boolean
  - `approxLat`, `approxLng`: Coordinates rounded to 3 decimal places (~110 m–500 m fuzzing)
  - `exactLat`, `exactLng`, `reporterContact`: Restricted fields omitted from API responses unless the requester is the ticket creator or assigned responder
  - `assignedVolunteerId`: String (nullable)
  - `leaseExpiresAt`: Number (Unix epoch seconds)
  - `photoS3Key`: String

### Table 2: `SheltersAndStock`
Tracks shelter metadata and itemized winter supply deficits/inventory.
- **Primary Key:** `PK = shelterId` (String), `SK = recordType` (`META` | `ITEM#BLANKET` | `ITEM#JUTE_COAT` | `ITEM#KIBBLE_KG` | `ITEM#FIRST_AID`)
- **GSI 1 (`UrgencyIndex`):** `PK = itemType` (String), `SK = urgencyScore` (Number)
- **DynamoDB Streams:** Enabled (`NEW_AND_OLD_IMAGES`)
- **Attributes (for `ITEM#*` records):**
  - `itemType`: String
  - `neededQty`: Number
  - `availableQty`: Number
  - `reservedQty`: Number
  - `urgency`: `CRITICAL` (3) | `HIGH` (2) | `MEDIUM` (1)
  - `lat`, `lng`, `geohash5`: Shelter location metadata

### Table 3: `DispatchBundles`
Tracks committed donor supply allocations, active volunteer pickups, and mid-route detour proposals.
- **Primary Key:** `PK = bundleId` (String, deterministic hash derived from `idempotencyKey` and `shelterId`)
- **GSI 1 (`StatusItemIndex`):** `PK = status` (String), `SK = createdAt` (ISO-8601 String)
- **Attributes:**
  - `donorId`: String
  - `shelterId`: String
  - `volunteerId`: String (nullable)
  - `items`: List of `{ itemType: String, qty: Number }`
  - `status`: `OPEN` | `CLAIMED` | `IN_TRANSIT` | `REDIRECT_PROPOSED` | `DELIVERED`
  - `proposedShelterId`: String (nullable)
  - `leaseExpiresAt`: Number (Unix epoch seconds)
  - `ttlExpireAt`: Number (Unix epoch seconds; applied strictly to ephemeral draft/session records)

### TTL vs. Operational Archival Semantics
DynamoDB Time-To-Live (TTL) deletes expired items asynchronously with variable deletion latency and is **not** used as a ticket archival or real-time lock-release mechanism:
- Completed, expired, or cancelled rescue tickets remain persisted with terminal statuses (`RESOLVED`, `EXPIRED`, `CANCELLED`) for audit trails and historical analytics.
- Active claim lock enforcement evaluates `leaseExpiresAt < :now` directly inside conditional write expressions for immediate, deterministic takeover if a responder becomes unresponsive.

---

## 5. Core Engineering Workflows (Plain Node.js ESM)

All backend Lambda handlers run directly on AWS Lambda `nodejs22.x` using `"type": "module"` in `backend/package.json`—requiring no TypeScript compilation step or build-time transpilation. Runtime input checking lives in `shared/validate.js`, and shared status/item enums live in `shared/constants.js` to guard against payload typos.

### A. Atomic Ticket Claiming & Lease Recovery
StrayShield prevents race conditions when multiple volunteers attempt to claim the same incident simultaneously, while enabling recovery if an assigned volunteer fails to confirm pickup within a 30-minute lease window.

```javascript
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../shared/ddb.js";
import { TICKET_STATUS, LEASE_SECONDS } from "../shared/constants.js";

const now = Math.floor(Date.now() / 1000);

await ddb.send(
  new UpdateCommand({
    TableName: process.env.TICKETS_TABLE,
    Key: { ticketId },
    UpdateExpression:
      "SET #s = :claimed, assignedVolunteerId = :vol, leaseExpiresAt = :lease, updatedAt = :updated",
    ConditionExpression:
      "#s = :open OR (#s = :claimed AND leaseExpiresAt < :now)",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: {
      ":claimed": TICKET_STATUS.CLAIMED,
      ":open": TICKET_STATUS.OPEN,
      ":vol": volunteerId,
      ":lease": now + LEASE_SECONDS, // 1800 seconds (30-minute confirmation window)
      ":now": now,
      ":updated": new Date().toISOString(),
    },
  })
);
```
- **Success (`200 OK`):** Atomically assigns the ticket and returns `exactLat`, `exactLng`, and `reporterContact` to the winning responder.
- **Conflict (`409 Conflict`):** Catches `error.name === "ConditionalCheckFailedException"` and signals the client to refresh ticket state.

### B. Weighted Resource Allocation Engine
When a donor offers quantity $Q$ of a supply item from coordinates $(lat_d, lng_d)$, StrayShield's `dispatch-service` queries open deficits via `UrgencyIndex`, filters candidate shelters within the configured radius $R_{\max}$ (default 15 km), and computes a normalized priority score for each shelter:

$$\text{Score} = 0.50 \cdot U_{\text{norm}} + 0.35 \cdot D_{\text{norm}} - 0.15 \cdot \text{Dist}_{\text{norm}}$$

Where:
- $U_{\text{norm}} \in \{1.0, 0.66, 0.33\}$ maps from `CRITICAL`, `HIGH`, and `MEDIUM` urgency tiers.
- $D_{\text{norm}} = \frac{\text{neededQty}}{\max(\text{neededQty}_{\text{candidates}})}$ represents relative deficit severity.
- $\text{Dist}_{\text{norm}} = \frac{\text{HaversineDistance}(d, s)}{R_{\max}}$ represents normalized travel overhead.

Candidates are sorted descending by `Score`, and quantities are greedily allocated via $\min(Q_{\text{remaining}}, \text{neededQty}_s)$ until the offered quantity is exhausted. The proposed multi-shelter split is returned to the donor for confirmation.

### C. Atomic Inventory Reservation
Upon donor confirmation, `dispatch-service` commits the multi-shelter split using a single DynamoDB **`TransactWriteCommand`** (`TransactWriteItems` API) to avoid partial reservations or negative deficits:
1. For each allocated shelter $i$: `Update` `SheltersAndStock` with `ConditionExpression: "neededQty >= :qty_i"`, decrementing `neededQty` and incrementing `reservedQty`.
2. `Put` the corresponding `DispatchBundles` item(s) with `ConditionExpression: "attribute_not_exists(bundleId)"` using a client-generated idempotency key so duplicate submissions on network retries are safely rejected.

### D. Event-Driven Mid-Route Detour Proposals
Rather than forcibly mutating an in-transit volunteer's route, StrayShield handles mid-route urgency changes via non-destructive proposals:
1. A shelter coordinator escalates an item deficit to `CRITICAL` in `SheltersAndStock`.
2. **DynamoDB Streams** invokes `streamProcessor.js`, unmarshalling `NewImage` and `OldImage` via `@aws-sdk/util-dynamodb`. The handler is designed to be idempotent to safely tolerate at-least-once stream delivery.
3. The processor queries active `CLAIMED` / `IN_TRANSIT` bundles carrying the matching `itemType` within a 5 km radius.
4. Eligible bundles are flagged with `status = REDIRECT_PROPOSED` and `proposedShelterId`, and an alert is dispatched via **Amazon SNS**.
5. The volunteer explicitly accepts or declines the detour via `POST /bundles/{id}/detour-response`, triggering an atomic inventory reallocation only upon acceptance.

---

## 6. Security, Privacy & Access Control

### Location Visibility Matrix
Location masking in StrayShield is enforced inside Lambda response serializers prior to returning HTTP responses—rather than relying solely on client-side UI logic.

| Role / Relationship | Location Precision Exposed | Audit Logging |
| :--- | :--- | :--- |
| **Public / Unauthenticated / Citizen** | Neighborhood zone (`approxLat`, `approxLng`) | None |
| **Verified Volunteer / Vet (Unassigned)** | Neighborhood zone + geohash cell distance | None |
| **Assigned Responder (Active Claim)** | Exact street coordinates (`exactLat`, `exactLng`) + reporter contact | Claim event & responder ID persisted |

### Operational Guardrails
- **Veterinary Credentialing:** Users registering under the `VET` Cognito group must supply a `vetLicenseId` validated by a Cognito Pre-Sign-Up Lambda trigger (`cognitoTriggers.js`). All medical ticket claims are recorded with responder identity and timestamps.
- **Medical Supply Restrictions:** Loose peer-to-peer medication listings are prohibited; medical items can only be pledged against predefined, sealed shelter wishlist items (`ITEM#FIRST_AID` or verified clinic deficits).
- **Media Handling:** Incident images are uploaded directly from the browser to Amazon S3 using short-lived, content-type-restricted presigned `PUT` URLs (`image/jpeg`, `image/png`, `image/webp`, max 5 MB).

---

## 7. REST API Specification

All protected StrayShield routes require a valid Amazon Cognito JWT in the `Authorization: Bearer <token>` header. Public read endpoints return masked location data and shelter summaries used by both `/` (Home / Landing Page) and `/map`.

| Method | Endpoint | Authorized Roles | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/uploads/presign` | Authenticated | Generates a short-lived S3 presigned `PUT` URL and returns the target `photoS3Key`. |
| `POST` | `/tickets` | `CITIZEN`, `VOLUNTEER`, `VET` | Creates a rescue ticket, computes `geohash5` and fuzzed coordinates, and triggers SNS if `needsVet` is true. |
| `GET` | `/tickets` | Public / All | Accepts `lat`, `lng`, `radiusKm`, and optional `needsVet` filter; queries `GeohashIndex` and applies backend location masking. |
| `POST` | `/tickets/{id}/claim` | `VOLUNTEER`, `VET` | Executes conditional atomic claim; returns exact location on `200 OK` or `409 Conflict` if already claimed. |
| `PATCH` | `/tickets/{id}/status` | Assigned `VOLUNTEER` / `VET` | Transitions ticket state (`EN_ROUTE` -> `RESOLVED`) with optional completion evidence key. |
| `GET` | `/shelters/inventory` | Public / All | Lists collection points, shelters, and active winter supply deficits. |
| `PATCH` | `/shelters/{id}/stock` | `SHELTER` | Updates itemized `neededQty`, `availableQty`, or `urgency` level (emits DynamoDB Stream event). |
| `POST` | `/allocations/recommend` | `CITIZEN`, `VOLUNTEER` | Executes the Weighted Allocation Engine and returns the recommended multi-shelter split. |
| `POST` | `/allocations/commit` | `CITIZEN`, `VOLUNTEER` | Atomically reserves inventory and creates `DispatchBundles` via `TransactWriteCommand`. |
| `POST` | `/bundles/{id}/claim` | `VOLUNTEER`, `VET` | Atomically claims a supply pickup bundle using a conditional write and lease window. |
| `POST` | `/bundles/{id}/detour-response` | Assigned `VOLUNTEER` | Accepts or declines a `REDIRECT_PROPOSED` mid-route shelter change. |

---

## 8. Repository Structure

The StrayShield codebase follows a decoupled frontend/backend monorepo structure with independent dependency manifests and deployment pipelines.

```text
strayshield/
├── frontend/                         # Next.js (TypeScript) + Tailwind CSS + Leaflet
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx              # Home / Landing Page (overview, workflow guide, role entry)
│   │   │   ├── map/page.tsx          # Live Dispatch Map (fuzzed zones & shelter deficits)
│   │   │   ├── report/page.tsx       # Stray Incident Ticket submission flow
│   │   │   ├── donate/page.tsx       # Allocation Engine calculator & pledge commit UI
│   │   │   ├── responder/page.tsx    # Active claims, vet triage filter & detour banner
│   │   │   └── shelter/page.tsx      # Shelter inventory & urgency management console
│   │   ├── components/               # Landing sections, map layers, status badges, ticket cards
│   │   └── lib/
│   │       ├── api.ts                # Typed HTTP client with Cognito JWT injection
│   │       └── auth.ts               # Cognito session & role helpers
│   └── package.json
└── backend/                          # AWS SAM / Plain Node.js (nodejs22.x ESM, zero build step)
    ├── template.yaml                 # Infrastructure as Code (DynamoDB, Lambdas, API GW, Streams, S3, Cognito)
    ├── package.json                  # { "type": "module" } + AWS SDK v3 / runtime dependencies
    ├── functions/
    │   ├── ticketService.js          # Presign URLs, ticket CRUD, geohash lookup, privacy masking, claims
    │   ├── dispatchService.js        # Weighted Allocation Engine & TransactWriteCommand commits
    │   ├── shelterService.js         # Shelter metadata & stock ledger handlers
    │   ├── streamProcessor.js        # Idempotent DynamoDB Streams consumer (detours & alerts)
    │   └── cognitoTriggers.js        # Pre-Sign-Up veterinary license format validation
    └── shared/
        ├── ddb.js                    # Shared DynamoDB DocumentClient singleton
        ├── constants.js              # Frozen enums (statuses, roles, item types, lease TTL)
        ├── validate.js               # Runtime payload & coordinate validators
        ├── geo.js                    # Geohash encoding, neighbor cell lookup & Haversine math
        └── response.js               # Standardized JSON responses & DynamoDB error mapper
```