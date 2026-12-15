/**
 * The single place the app picks its data adapter. Components import `api`
 * and never know whether it is mock or HTTP.
 */
import type { KarvanApi } from "./types";
import { mockApi } from "./mock-adapter";
import { httpAdapter } from "./http-adapter";

const useHttp = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);

/**
 * The mock adapter is already wrapped in the simulated network, so callers get
 * the 150–600ms delay and the seeded error toggle described in the brief (§3).
 */
export const api: KarvanApi = useHttp ? httpAdapter : mockApi;

export type { KarvanApi } from "./types";
