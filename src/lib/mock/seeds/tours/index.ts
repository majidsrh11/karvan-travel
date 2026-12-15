import type { TourSeed } from "../tour-seed-types";
import { KYOTO } from "./01-kyoto";
import { PERSIA } from "./02-persia";
import { BALI } from "./03-bali";
import { SANTORINI, ICELAND } from "./04-05-greece-iceland";
import { MARRAKECH, MARA } from "./06-07-morocco-mara";
import { CAPPADOCIA, AMALFI } from "./08-09-cappadocia-amalfi";
import { HALONG } from "./10-halong";
import { MACHU } from "./11-peru";
import { QUEENSTOWN } from "./12-queenstown";

/** The twelve hand-written flagship tours, in display order. */
export const FLAGSHIP_TOURS: TourSeed[] = [
  KYOTO,
  PERSIA,
  BALI,
  SANTORINI,
  ICELAND,
  MARRAKECH,
  MARA,
  CAPPADOCIA,
  AMALFI,
  HALONG,
  MACHU,
  QUEENSTOWN,
];
