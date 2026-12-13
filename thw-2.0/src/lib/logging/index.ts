type Level = "debug" | "info" | "warn" | "error";

/** Small structured logger; Rust has its own logging module. */
function emit(level: Level, scope: string, message: string, detail?: unknown): void {
  const line = `[THW2:${level}] ${scope}: ${message}`;
  if (detail === undefined) {
    (console[level === "debug" ? "log" : level] as (...args: unknown[]) => void)(line);
  } else {
    (console[level === "debug" ? "log" : level] as (...args: unknown[]) => void)(line, detail);
  }
}

export const log = {
  debug: (scope: string, message: string, detail?: unknown) => emit("debug", scope, message, detail),
  info: (scope: string, message: string, detail?: unknown) => emit("info", scope, message, detail),
  warn: (scope: string, message: string, detail?: unknown) => emit("warn", scope, message, detail),
  error: (scope: string, message: string, detail?: unknown) => emit("error", scope, message, detail),
};
