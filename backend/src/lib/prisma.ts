import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const url = new URL(databaseUrl);
const schema = url.searchParams.get("schema") ?? "public";

if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) {
  throw new Error("Invalid database schema");
}

url.searchParams.delete("schema");

const adapter = new PrismaPg(
  {
    connectionString: url.toString(),
    options: `-c search_path=${schema}`,
  },
  {
    schema,
  }
);

export const prisma = new PrismaClient({
  adapter,
});
