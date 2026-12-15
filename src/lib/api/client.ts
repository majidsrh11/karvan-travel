/**
 * The single place the app picks its data adapter. Components import `api`
 * and never know whether it is mock or HTTP.
 */
import type { KarvanApi } from "./types";
import { mockAdapter } from "./mock-adapter";
import { httpAdapter } from "./http-adapter";

const useHttp = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);

export const api: KarvanApi = useHttp ? httpAdapter : mockAdapter;

export type { KarvanApi } from "./types";
