/**
 * Types for the hand-written flagship content.
 */
import type { GroupType, TravelStyle } from "@/lib/schemas";

export interface DaySeed {
  title: [string, string];
  description: [string, string];
  stops: { name: [string, string]; lat: number; lng: number }[];
  meals: ("breakfast" | "lunch" | "dinner")[];
  image: string;
}

export interface TourSeed {
  id: string;
  slug: string;
  title: [string, string];
  summary: [string, string];
  destinationId: string;
  destinationIds: string[];
  style: TravelStyle;
  groupType: GroupType;
  activityLevel: number;
  languages: string[];
  startCity: [string, string];
  endCity: [string, string];
  durationDays: number;
  maxTravelersPerBooking: number;
  signature: boolean;
  basePriceCents: number;
  discountPercent: number;
  depositPercent: number;
  highlights: [string, string][];
  inclusions: [string, string][];
  exclusions: [string, string][];
  designerNote: [string, string];
  designerId: string;
  badges: string[];
  days: DaySeed[];
}
