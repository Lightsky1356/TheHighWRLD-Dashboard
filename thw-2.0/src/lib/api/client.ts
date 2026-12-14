import { config } from "../config";
import type { ApiError } from "../types";

/** One API client for the existing Cloudflare Workers. No credentials here. */
export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.startsWith("http") ? path : import.meta.env.DEV ? path : `${config.apiOrigin}${path}`;
  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...init,
    method: "GET",
  });
  return readJson<T>(response);
}

export async function apiPost<T>(path: string, body: unknown, init?: RequestInit): Promise<T> {
  const url = path.startsWith("http") ? path : import.meta.env.DEV ? path : `${config.apiOrigin}${path}`;
  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...init,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(body),
  });
  return readJson<T>(response);
}

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || (data as ApiError).error) {
    const err = (data as ApiError).error ?? `HTTP ${response.status}`;
    throw new Error(err);
  }
  return data as T;
}
