import { getSession } from "./auth";
import type {
  AllocationRecommendation,
  DispatchBundle,
  ItemType,
  RescueTicket,
  Shelter,
  TicketSeverity,
  TicketStatus,
  UrgencyLevel,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Local stateful demo store (used when NEXT_PUBLIC_API_URL is not configured)
let localTickets: RescueTicket[] = [
  {
    ticketId: "TK-4092",
    status: "CLAIMED",
    severity: "COLD_EXPOSURE",
    needsVet: true,
    landmark: "North Pier Freight Yard",
    notes: "Medium-sized shepherd shivering near east gate, limping on front left paw.",
    geohash5: "9q8yy",
    approxLat: 37.781,
    approxLng: -122.412,
    exactLat: 37.78142,
    exactLng: -122.41231,
    reporterContact: "+1-555-0192",
    assignedVolunteerId: "usr-volunteer-01",
    leaseExpiresAt: Math.floor(Date.now() / 1000) + 1440,
    photoS3Key: "incidents/demo/tk4092.jpg",
    createdAt: "2026-12-19T22:15:00Z",
    updatedAt: "2026-12-19T22:20:00Z",
    locationPrecision: "FUZZED_NEIGHBORHOOD",
  },
  {
    ticketId: "TK-4088",
    status: "OPEN",
    severity: "INJURY_CRITICAL",
    needsVet: true,
    landmark: "Elmwood Underpass",
    notes: "Frostbitten paw, sheltering under concrete stairwell.",
    geohash5: "9q8yx",
    approxLat: 37.768,
    approxLng: -122.429,
    assignedVolunteerId: null,
    leaseExpiresAt: null,
    photoS3Key: null,
    createdAt: "2026-12-19T23:02:00Z",
    updatedAt: "2026-12-19T23:02:00Z",
    locationPrecision: "FUZZED_NEIGHBORHOOD",
  },
  {
    ticketId: "TK-4085",
    status: "OPEN",
    severity: "HUNGER",
    needsVet: false,
    landmark: "Civic Transit Plaza",
    notes: "Two stray terriers near warm steam vent, no visible injuries.",
    geohash5: "9q8yz",
    approxLat: 37.794,
    approxLng: -122.403,
    assignedVolunteerId: null,
    leaseExpiresAt: null,
    photoS3Key: null,
    createdAt: "2026-12-19T21:40:00Z",
    updatedAt: "2026-12-19T21:40:00Z",
    locationPrecision: "FUZZED_NEIGHBORHOOD",
  },
];

let localShelters: Shelter[] = [
  {
    shelterId: "hearthstone-haven",
    name: "Hearthstone Haven",
    lat: 37.789,
    lng: -122.401,
    geohash5: "9q8yy",
    items: [
      { itemType: "ITEM#BLANKET", neededQty: 18, availableQty: 6, reservedQty: 12, urgency: "CRITICAL", urgencyScore: 3 },
      { itemType: "ITEM#JUTE_COAT", neededQty: 24, availableQty: 10, reservedQty: 6, urgency: "HIGH", urgencyScore: 2 },
      { itemType: "ITEM#KIBBLE_KG", neededQty: 70, availableQty: 40, reservedQty: 30, urgency: "CRITICAL", urgencyScore: 3 },
      { itemType: "ITEM#FIRST_AID", neededQty: 10, availableQty: 4, reservedQty: 2, urgency: "MEDIUM", urgencyScore: 1 },
    ],
  },
  {
    shelterId: "bayview-rescue-loft",
    name: "Bayview Rescue Loft",
    lat: 37.752,
    lng: -122.425,
    geohash5: "9q8yx",
    items: [
      { itemType: "ITEM#BLANKET", neededQty: 14, availableQty: 8, reservedQty: 4, urgency: "HIGH", urgencyScore: 2 },
      { itemType: "ITEM#JUTE_COAT", neededQty: 16, availableQty: 5, reservedQty: 4, urgency: "HIGH", urgencyScore: 2 },
      { itemType: "ITEM#KIBBLE_KG", neededQty: 70, availableQty: 25, reservedQty: 15, urgency: "HIGH", urgencyScore: 2 },
      { itemType: "ITEM#FIRST_AID", neededQty: 8, availableQty: 3, reservedQty: 1, urgency: "MEDIUM", urgencyScore: 1 },
    ],
  },
  {
    shelterId: "pinehurst-clinic",
    name: "Pinehurst Clinic",
    lat: 37.798,
    lng: -122.442,
    geohash5: "9q8yz",
    items: [
      { itemType: "ITEM#BLANKET", neededQty: 8, availableQty: 12, reservedQty: 2, urgency: "MEDIUM", urgencyScore: 1 },
      { itemType: "ITEM#JUTE_COAT", neededQty: 10, availableQty: 9, reservedQty: 0, urgency: "MEDIUM", urgencyScore: 1 },
      { itemType: "ITEM#KIBBLE_KG", neededQty: 45, availableQty: 30, reservedQty: 10, urgency: "MEDIUM", urgencyScore: 1 },
      { itemType: "ITEM#FIRST_AID", neededQty: 12, availableQty: 6, reservedQty: 4, urgency: "CRITICAL", urgencyScore: 3 },
    ],
  },
];

let localBundles: DispatchBundle[] = [
  {
    bundleId: "BD-204",
    donorId: "usr-citizen-01",
    shelterId: "hearthstone-haven",
    shelterName: "Hearthstone Haven",
    volunteerId: "usr-volunteer-01",
    items: [
      { itemType: "ITEM#KIBBLE_KG", qty: 60 },
      { itemType: "ITEM#JUTE_COAT", qty: 12 },
    ],
    status: "REDIRECT_PROPOSED",
    proposedShelterId: "bayview-rescue-loft",
    proposedShelterName: "Bayview Rescue Loft",
    leaseExpiresAt: Math.floor(Date.now() / 1000) + 1122,
    createdAt: "2026-12-19T22:10:00Z",
    updatedAt: "2026-12-19T22:30:00Z",
  },
];

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const session = getSession();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || `API Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchTickets(params?: {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  needsVet?: boolean;
}): Promise<RescueTicket[]> {
  if (API_BASE) {
    const qs = new URLSearchParams();
    if (params?.lat !== undefined) qs.set("lat", String(params.lat));
    if (params?.lng !== undefined) qs.set("lng", String(params.lng));
    if (params?.radiusKm !== undefined) qs.set("radiusKm", String(params.radiusKm));
    if (params?.needsVet !== undefined) qs.set("needsVet", String(params.needsVet));
    const data = await apiFetch<{ tickets: RescueTicket[] }>(`/tickets?${qs.toString()}`);
    return data.tickets;
  }
  const session = getSession();
  return localTickets
    .filter((t) => (params?.needsVet ? t.needsVet : true))
    .map((t) => {
      const privileged =
        Boolean(session?.userId) && t.assignedVolunteerId === session?.userId;
      return {
        ...t,
        locationPrecision: privileged ? "EXACT" : "FUZZED_NEIGHBORHOOD",
        exactLat: privileged ? t.exactLat : undefined,
        exactLng: privileged ? t.exactLng : undefined,
        reporterContact: privileged ? t.reporterContact : undefined,
      };
    });
}

export async function fetchSheltersInventory(): Promise<Shelter[]> {
  if (API_BASE) {
    const data = await apiFetch<{ shelters: Shelter[] }>("/shelters/inventory");
    return data.shelters;
  }
  return JSON.parse(JSON.stringify(localShelters));
}

export async function fetchBundles(): Promise<DispatchBundle[]> {
  return JSON.parse(JSON.stringify(localBundles));
}

export async function presignPhotoUpload(
  contentType: string,
  fileSize: number
): Promise<{ uploadUrl: string; photoS3Key: string }> {
  if (API_BASE) {
    return apiFetch("/uploads/presign", {
      method: "POST",
      body: JSON.stringify({ contentType, fileSize }),
    });
  }
  return {
    uploadUrl: "https://s3.amazonaws.com/strayshield-photos/demo-presigned",
    photoS3Key: `incidents/demo/${Date.now()}.jpg`,
  };
}

export async function createRescueTicket(payload: {
  severity: TicketSeverity;
  lat: number;
  lng: number;
  landmark: string;
  notes: string;
  needsVet: boolean;
  photoS3Key?: string | null;
}): Promise<RescueTicket> {
  if (API_BASE) {
    return apiFetch("/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  const approxLat = Math.round(payload.lat * 1000) / 1000;
  const approxLng = Math.round(payload.lng * 1000) / 1000;
  const now = new Date().toISOString();
  const ticket: RescueTicket = {
    ticketId: `TK-${Math.floor(4100 + Math.random() * 800)}`,
    status: "OPEN",
    severity: payload.severity,
    needsVet: payload.needsVet,
    landmark: payload.landmark,
    notes: payload.notes,
    geohash5: "9q8yy",
    approxLat,
    approxLng,
    exactLat: payload.lat,
    exactLng: payload.lng,
    assignedVolunteerId: null,
    leaseExpiresAt: null,
    photoS3Key: payload.photoS3Key || null,
    createdAt: now,
    updatedAt: now,
    locationPrecision: "FUZZED_NEIGHBORHOOD",
  };
  localTickets = [ticket, ...localTickets];
  return ticket;
}

export async function claimRescueTicket(ticketId: string): Promise<RescueTicket> {
  if (API_BASE) {
    return apiFetch(`/tickets/${ticketId}/claim`, { method: "POST" });
  }
  const session = getSession();
  const userId = session?.userId || "usr-volunteer-01";
  const now = Math.floor(Date.now() / 1000);
  const idx = localTickets.findIndex((t) => t.ticketId === ticketId);
  if (idx === -1) throw new Error("Ticket not found");
  const t = localTickets[idx];
  if (t.status !== "OPEN" && !(t.status === "CLAIMED" && (t.leaseExpiresAt || 0) < now)) {
    throw new Error("409 Conflict: Ticket already claimed with an active lease.");
  }
  const updated: RescueTicket = {
    ...t,
    status: "CLAIMED",
    assignedVolunteerId: userId,
    leaseExpiresAt: now + 1800,
    updatedAt: new Date().toISOString(),
    locationPrecision: "EXACT",
    exactLat: t.exactLat ?? t.approxLat + 0.0004,
    exactLng: t.exactLng ?? t.approxLng - 0.0003,
    reporterContact: t.reporterContact ?? "+1-555-0148",
  };
  localTickets[idx] = updated;
  return updated;
}

export async function updateTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<RescueTicket> {
  if (API_BASE) {
    return apiFetch(`/tickets/${ticketId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }
  const idx = localTickets.findIndex((t) => t.ticketId === ticketId);
  if (idx === -1) throw new Error("Ticket not found");
  localTickets[idx] = {
    ...localTickets[idx],
    status,
    updatedAt: new Date().toISOString(),
  };
  return localTickets[idx];
}

export async function recommendAllocations(payload: {
  itemType: ItemType;
  quantity: number;
  lat: number;
  lng: number;
  radiusKm?: number;
}): Promise<{ allocations: AllocationRecommendation[]; unallocatedQty: number }> {
  if (API_BASE) {
    return apiFetch("/allocations/recommend", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  const maxRadius = payload.radiusKm ?? 15;
  const urgencyNorm: Record<UrgencyLevel, number> = {
    CRITICAL: 1.0,
    HIGH: 0.66,
    MEDIUM: 0.33,
  };

  const candidates = localShelters
    .map((s) => {
      const item = s.items.find((i) => i.itemType === payload.itemType);
      if (!item || item.neededQty <= 0) return null;
      const dist = haversineKm(payload.lat, payload.lng, s.lat, s.lng);
      if (dist > maxRadius) return null;
      return { shelter: s, item, dist };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (candidates.length === 0) {
    return { allocations: [], unallocatedQty: payload.quantity };
  }

  const maxNeeded = Math.max(...candidates.map((c) => c.item.neededQty));
  const scored = candidates
    .map((c) => {
      const u = urgencyNorm[c.item.urgency] ?? 0.33;
      const d = maxNeeded > 0 ? c.item.neededQty / maxNeeded : 0;
      const distNorm = c.dist / maxRadius;
      const score = Math.round((0.5 * u + 0.35 * d - 0.15 * distNorm) * 1000) / 1000;
      return { ...c, score };
    })
    .sort((a, b) => b.score - a.score);

  let rem = payload.quantity;
  const allocations: AllocationRecommendation[] = [];
  for (const c of scored) {
    if (rem <= 0) break;
    const alloc = Math.min(rem, c.item.neededQty);
    if (alloc > 0) {
      allocations.push({
        shelterId: c.shelter.shelterId,
        shelterName: c.shelter.name,
        itemType: payload.itemType,
        urgency: c.item.urgency,
        distanceKm: Math.round(c.dist * 10) / 10,
        score: c.score,
        neededQty: c.item.neededQty,
        allocatedQty: alloc,
      });
      rem -= alloc;
    }
  }
  return { allocations, unallocatedQty: rem };
}

export async function commitAllocations(payload: {
  idempotencyKey: string;
  allocations: AllocationRecommendation[];
}): Promise<{ bundles: DispatchBundle[] }> {
  if (API_BASE) {
    return apiFetch("/allocations/commit", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  const now = new Date().toISOString();
  const created: DispatchBundle[] = payload.allocations.map((a, idx) => {
    const shelter = localShelters.find((s) => s.shelterId === a.shelterId);
    const item = shelter?.items.find((i) => i.itemType === a.itemType);
    if (item) {
      item.neededQty = Math.max(0, item.neededQty - a.allocatedQty);
      item.reservedQty += a.allocatedQty;
    }
    return {
      bundleId: `BD-${Math.floor(210 + Math.random() * 700)}-${idx}`,
      donorId: getSession()?.userId || "usr-citizen-01",
      shelterId: a.shelterId,
      shelterName: a.shelterName,
      volunteerId: null,
      items: [{ itemType: a.itemType, qty: a.allocatedQty }],
      status: "OPEN",
      proposedShelterId: null,
      leaseExpiresAt: null,
      createdAt: now,
      updatedAt: now,
    };
  });
  localBundles = [...created, ...localBundles];
  return { bundles: created };
}

export async function respondToDetour(
  bundleId: string,
  accept: boolean
): Promise<DispatchBundle> {
  if (API_BASE) {
    const data = await apiFetch<{ bundle: DispatchBundle }>(
      `/bundles/${bundleId}/detour-response`,
      {
        method: "POST",
        body: JSON.stringify({ accept }),
      }
    );
    return data.bundle;
  }
  const idx = localBundles.findIndex((b) => b.bundleId === bundleId);
  if (idx === -1) throw new Error("Bundle not found");
  const b = localBundles[idx];
  localBundles[idx] = {
    ...b,
    status: "IN_TRANSIT",
    shelterId: accept && b.proposedShelterId ? b.proposedShelterId : b.shelterId,
    shelterName: accept && b.proposedShelterName ? b.proposedShelterName : b.shelterName,
    proposedShelterId: null,
    proposedShelterName: null,
    updatedAt: new Date().toISOString(),
  };
  return localBundles[idx];
}

export async function updateShelterStock(
  shelterId: string,
  payload: { itemType: ItemType; neededQty?: number; availableQty?: number; urgency?: UrgencyLevel }
): Promise<void> {
  if (API_BASE) {
    await apiFetch(`/shelters/${shelterId}/stock`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return;
  }
  const shelter = localShelters.find((s) => s.shelterId === shelterId);
  const item = shelter?.items.find((i) => i.itemType === payload.itemType);
  if (item) {
    if (payload.neededQty !== undefined) item.neededQty = payload.neededQty;
    if (payload.availableQty !== undefined) item.availableQty = payload.availableQty;
    if (payload.urgency !== undefined) {
      item.urgency = payload.urgency;
      item.urgencyScore = payload.urgency === "CRITICAL" ? 3 : payload.urgency === "HIGH" ? 2 : 1;
    }
  }
}

