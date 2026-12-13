/** Non-sensitive configuration. Credentials stay in Cloudflare, never here. */
export const config = {
  appName: "TheHighWRLD 2.0",
  apiOrigin: import.meta.env.VITE_API_ORIGIN ?? "https://thehighwrlddashboard.pages.dev",
  discordClientId: "1533294159039827988",
  defaultCoverKey: "fenty",
  pauseAssetKey: "pause",
  inviteUrl: "https://discord.gg/eBSTvCUgBp",
} as const;

export type AppConfig = typeof config;
