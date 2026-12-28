"use client";

export const subscribeNoop = () => () => {};
export const getClientSnapshot = () => true;
export const getServerSnapshot = () => false;

export { money, parseISO, addDaysISO, startOfWeekISO, shiftMonthISO, monthCells } from "../bookings/shared";

export const STYLE_OPTIONS = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
] as const;

export const GROUP_OPTIONS = ["small-group", "private", "family"] as const;
