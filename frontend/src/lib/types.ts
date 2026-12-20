export type RoleGroup = "CITIZEN" | "VOLUNTEER" | "SHELTER" | "VET";

export type TicketStatus =
  | "OPEN"
  | "CLAIMED"
  | "EN_ROUTE"
  | "RESOLVED"
  | "EXPIRED"
  | "CANCELLED";

export type TicketSeverity = "COLD_EXPOSURE" | "HUNGER" | "INJURY_CRITICAL";

export type ItemType =
  | "ITEM#BLANKET"
  | "ITEM#JUTE_COAT"
  | "ITEM#KIBBLE_KG"
  | "ITEM#FIRST_AID";

export type UrgencyLevel = "CRITICAL" | "HIGH" | "MEDIUM";

export type BundleStatus =
  | "OPEN"
  | "CLAIMED"
  | "IN_TRANSIT"
  | "REDIRECT_PROPOSED"
  | "DELIVERED";

export interface RescueTicket {
  ticketId: string;
  status: TicketStatus;
  severity: TicketSeverity;
  needsVet: boolean;
  landmark: string;
  notes: string;
  geohash5: string;
  approxLat: number;
  approxLng: number;
  exactLat?: number;
  exactLng?: number;
  reporterContact?: string | null;
  assignedVolunteerId: string | null;
  leaseExpiresAt: number | null;
  photoS3Key: string | null;
  createdAt: string;
  updatedAt: string;
  locationPrecision: "EXACT" | "FUZZED_NEIGHBORHOOD";
}

export interface ShelterItem {
  itemType: ItemType;
  neededQty: number;
  availableQty: number;
  reservedQty: number;
  urgency: UrgencyLevel;
  urgencyScore: number;
}

export interface Shelter {
  shelterId: string;
  name: string;
  lat: number;
  lng: number;
  geohash5: string;
  items: ShelterItem[];
}

export interface AllocationRecommendation {
  shelterId: string;
  shelterName: string;
  itemType: ItemType;
  urgency: UrgencyLevel;
  distanceKm: number;
  score: number;
  neededQty: number;
  allocatedQty: number;
}

export interface DispatchBundle {
  bundleId: string;
  donorId: string;
  shelterId: string;
  shelterName?: string;
  volunteerId: string | null;
  items: { itemType: ItemType; qty: number }[];
  status: BundleStatus;
  proposedShelterId: string | null;
  proposedShelterName?: string | null;
  leaseExpiresAt: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  userId: string;
  email: string;
  role: RoleGroup;
  vetLicenseId?: string;
  token: string;
}

