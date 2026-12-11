import "dotenv/config";
import { z } from "zod";
import { validateConfig } from "../config/env.js";

async function main() {
  const emailResult = z
    .string()
    .trim()
    .email()
    .toLowerCase()
    .safeParse(process.argv[2]);

  if (!emailResult.success) {
    throw new Error(
      "Usage: npm run admin:promote -- user@example.com"
    );
  }

  const config = validateConfig(process.env);
  const url = new URL(config.databaseUrl);

  if (
    url.hostname !== "127.0.0.1" ||
    url.pathname !== "/event_ticket_booking" ||
    (url.searchParams.get("schema") ?? "public") !== "public"
  ) {
    throw new Error(
      "Admin provisioning requires the local development database"
    );
  }

  const { prisma } = await import("../lib/prisma.js");

  try {
    const user = await prisma.user.findUnique({
      where: {
        email: emailResult.data,
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      throw new Error(
        "User not found. Register the account first."
      );
    }

    if (user.role === "ADMIN") {
      console.log("User is already an administrator.");
      return;
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        role: "ADMIN",
      },
      select: {
        email: true,
        role: true,
      },
    });

    console.log("Administrator provisioned successfully.");
    console.log(updatedUser);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error
      ? error.message
      : "Administrator provisioning failed"
  );

  process.exitCode = 1;
});
