# StrayShield — Winter Stray Relief & Resource Dispatch Engine

StrayShield is a real-time, event-driven coordination and logistics platform connecting community donors, field volunteers, animal shelters, and verified veterinarians for winter stray relief and resource dispatch.

## Architecture

- **Frontend (`frontend/`):** Next.js 15 (App Router, TypeScript), Tailwind CSS (*StrayShield Hearth* design system), Three.js procedural 3D stages, and Leaflet.js + OpenStreetMap spatial dispatch map.
- **Backend (`backend/`):** AWS SAM serverless application running plain Node.js (`nodejs22.x` ESM) Lambdas backed by Amazon DynamoDB (`RescueTickets`, `SheltersAndStock` with Streams, `DispatchBundles`), Amazon S3 (presigned photo uploads), Amazon SNS, and Amazon Cognito.

## Quick Start (Local Frontend Demo Mode)

You only need to run the frontend to explore the full application locally. When `NEXT_PUBLIC_API_URL` is unset (default in `frontend/.env.local`), [api.ts](frontend/src/lib/api.ts) automatically uses an in-memory stateful store implementing the Weighted Allocation Engine, 30-minute claim leases, geohash5 privacy masking, and mid-route detour proposals.

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### Frontend Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Home / Overview with interactive 3D Hearth Paw & Winter Stag stages and live summary stats |
| `/loop` | Interactive 4-stage Rescue & Supply Loop diorama |
| `/map` | Live Dispatch Ledger & Leaflet.js OpenStreetMap with fuzzed neighborhood zones |
| `/report` | Stray Incident Ticket intake with severity classification, S3 presigned photo staging, and 3D fuzz dome |
| `/donate` | Smart Allocation UI powered by the Weighted Allocation Engine (`0.50·U + 0.35·D - 0.15·Dist`) |
| `/responder` | Responder & Verified Vet Console with 30-minute atomic lease claims and detour banner |
| `/shelter` | Shelter Stock Console for itemized deficit management and `CRITICAL` urgency escalation |
| `/workspaces` | Role Workspaces switcher (`Citizen & Donor`, `Field Volunteer`, `Verified Vet`, `Shelter Coordinator`) |
| `/login`, `/signup`, `/reset-password` | Cognito auth flows (including `VET` license ID Pre-Sign-Up validation) |

## Backend Tests & AWS Deployment

### Run Backend Unit Tests

```bash
cd backend
npm install
npm test
```

### Deploy Backend to AWS (SAM)

```bash
cd backend
sam build
sam deploy --guided
```

After deployment, copy the `HttpApiUrl`, `UserPoolId`, and `UserPoolClientId` stack outputs into `frontend/.env.local` (see `frontend/.env.example`):

```env
NEXT_PUBLIC_API_URL=https://<your-api-id>.execute-api.<region>.amazonaws.com
NEXT_PUBLIC_AWS_REGION=<region>
NEXT_PUBLIC_COGNITO_USER_POOL_ID=<user-pool-id>
NEXT_PUBLIC_COGNITO_CLIENT_ID=<client-id>
```

## Core Engineering Guarantees

- **Atomic Ticket & Bundle Claiming:** Conditional DynamoDB `UpdateCommand` (`#s = :open OR (#s = :claimed AND leaseExpiresAt < :now)`) prevents duplicate dispatches and recovers abandoned 30-minute leases without waiting for TTL.
- **Weighted Allocation & ACID Reservation:** Greedy allocation within 15 km committed atomically via `TransactWriteCommand` using deterministic SHA-256 idempotency keys.
- **Non-Destructive Mid-Route Detours:** `SheltersAndStock` DynamoDB Streams (`NEW_AND_OLD_IMAGES`) trigger `streamProcessor.js` on `CRITICAL` escalations to propose `REDIRECT_PROPOSED` detours to nearby `IN_TRANSIT` bundles.
- **Server-Side Location Privacy:** `exactLat`, `exactLng`, and `reporterContact` are stripped by Lambda serializers unless the requester is the ticket creator or assigned responder.

