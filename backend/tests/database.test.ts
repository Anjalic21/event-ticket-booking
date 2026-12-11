import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";

describe("Database connection", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("should connect to the isolated test schema", async () => {
    const result = await prisma.$queryRaw<
      { schema: string }[]
    >`SELECT current_schema() AS schema`;

    expect(result[0]?.schema).toBe("test");
  });

  it("should access the User table", async () => {
    const count = await prisma.user.count();

    expect(count).toBeGreaterThanOrEqual(0);
  });
});
