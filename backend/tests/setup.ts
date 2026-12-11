import dotenv from "dotenv";

const result = dotenv.config({
  path: ".env.test",
  override: true,
});

if (result.error) {
  throw new Error("Unable to load .env.test");
}

const databaseUrl = result.parsed?.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Test database URL is missing");
}

const url = new URL(databaseUrl);

if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "5432" ||
  url.username !== "event_app" ||
  url.pathname !== "/event_ticket_booking" ||
  url.searchParams.get("schema") !== "test"
) {
  throw new Error("Unsafe test database configuration");
}

process.env.DATABASE_URL = databaseUrl;

const jwtSecret = result.parsed?.JWT_SECRET;

if (
  !jwtSecret ||
  Buffer.byteLength(jwtSecret, "utf8") < 32 ||
  jwtSecret.startsWith("REPLACE_WITH_")
) {
  throw new Error("Test JWT secret is missing or invalid");
}

process.env.JWT_SECRET = jwtSecret;
