"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { TourFilter } from "./types";

/** Typed React Query hooks over the active adapter (brief §2 / Phase 2). */

export const queryKeys = {
  tours: (filter: TourFilter) => ["tours", filter] as const,
  tour: (slug: string) => ["tour", slug] as const,
  departures: (tourId: string) => ["departures", tourId] as const,
  similar: (tourId: string) => ["similar", tourId] as const,
  destinations: () => ["destinations"] as const,
  destination: (slug: string) => ["destination", slug] as const,
  reviews: (tourId: string) => ["reviews", tourId] as const,
  journal: () => ["journal"] as const,
  bookings: (customerId?: string) => ["bookings", customerId ?? "all"] as const,
};

export function useTours(filter: TourFilter = {}) {
  return useQuery({
    queryKey: queryKeys.tours(filter),
    queryFn: () => api.tours.list(filter),
  });
}

export function useTour(slug: string) {
  return useQuery({
    queryKey: queryKeys.tour(slug),
    queryFn: () => api.tours.bySlug(slug),
  });
}

export function useDepartures(tourId: string) {
  return useQuery({
    queryKey: queryKeys.departures(tourId),
    queryFn: () => api.tours.departures(tourId),
    enabled: Boolean(tourId),
  });
}

export function useSimilarTours(tourId: string) {
  return useQuery({
    queryKey: queryKeys.similar(tourId),
    queryFn: () => api.tours.similar(tourId),
    enabled: Boolean(tourId),
  });
}

export function useDestinations() {
  return useQuery({
    queryKey: queryKeys.destinations(),
    queryFn: () => api.destinations.list(),
  });
}

export function useDestination(slug: string) {
  return useQuery({
    queryKey: queryKeys.destination(slug),
    queryFn: () => api.destinations.bySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useTourReviews(tourId: string) {
  return useQuery({
    queryKey: queryKeys.reviews(tourId),
    queryFn: () => api.reviews.forTour(tourId),
    enabled: Boolean(tourId),
  });
}

export function useJournal(limit?: number) {
  return useQuery({
    queryKey: queryKeys.journal(),
    queryFn: () => api.journal.list(limit),
  });
}

export function useBookings(customerId?: string) {
  return useQuery({
    queryKey: queryKeys.bookings(customerId),
    queryFn: () => api.bookings.list(customerId),
  });
}
