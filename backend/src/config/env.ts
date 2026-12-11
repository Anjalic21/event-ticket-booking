export interface AppConfig {
  databaseUrl: string;
  jwtSecret: string;
  port: number;
  corsOrigin: string;
}

export function validateConfig(
  env: NodeJS.ProcessEnv
): AppConfig {
  const databaseUrl = env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  let parsedDatabaseUrl: URL;

  try {
    parsedDatabaseUrl = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL must be a valid URL");
  }

  if (
    parsedDatabaseUrl.protocol !== "postgresql:" &&
    parsedDatabaseUrl.protocol !== "postgres:"
  ) {
    throw new Error("DATABASE_URL must use PostgreSQL");
  }

  if (
    !parsedDatabaseUrl.hostname ||
    !parsedDatabaseUrl.username ||
    parsedDatabaseUrl.pathname.length <= 1
  ) {
    throw new Error("DATABASE_URL is incomplete");
  }

  const schema =
    parsedDatabaseUrl.searchParams.get("schema") ?? "public";

  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) {
    throw new Error("Invalid database schema");
  }

  const jwtSecret = env.JWT_SECRET;

  if (
    !jwtSecret ||
    Buffer.byteLength(jwtSecret, "utf8") < 32 ||
    jwtSecret.startsWith("REPLACE_WITH_")
  ) {
    throw new Error("JWT_SECRET is missing or invalid");
  }

  const rawPort = env.PORT ?? "3000";
  const port = Number(rawPort);

  if (
    !/^\d+$/.test(rawPort) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("PORT must be an integer from 1 to 65535");
  }

  const corsOrigin =
    env.CORS_ORIGIN ?? "http://localhost:5173";

  let parsedOrigin: URL;

  try {
    parsedOrigin = new URL(corsOrigin);
  } catch {
    throw new Error("CORS_ORIGIN must be a valid origin");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== corsOrigin
  ) {
    throw new Error("CORS_ORIGIN must be an HTTP or HTTPS origin");
  }

  return {
    databaseUrl,
    jwtSecret,
    port,
    corsOrigin,
  };
}
