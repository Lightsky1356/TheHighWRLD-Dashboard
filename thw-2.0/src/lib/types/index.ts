export interface Track {
  title: string;
  tag: string;
  artist: string;
  category: string;
  url: string;
  duration?: number;
  cover?: string;
  producer?: string;
  year?: string;
}

export interface SiteUser {
  uid: string;
  name?: string;
  email?: string;
  avatar?: string;
  discord?: boolean;
  google?: boolean;
}

export interface ThemePreference {
  theme: string;
  mode: "glass" | "dark";
  language: string;
  accent?: string;
  movingColors: boolean;
  blobsEnabled: boolean;
}

export interface Bootstrap {
  ok: boolean;
  user?: SiteUser | null;
  announcements?: unknown[];
  trending?: unknown[];
  config?: Record<string, unknown>;
}

export interface ApiError {
  error: string;
  code?: string;
}

export interface PresenceStatus {
  enabled: boolean;
  connected: boolean;
  loggedIn: boolean;
  available: boolean;
  error?: string | null;
  clientId?: string | null;
}
