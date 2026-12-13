import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { Mock } from "vitest";

const VALID_DEV_DATABASE_URL =
  "postgresql://synthetic_user:synthetic_pass@127.0.0.1:5432/event_ticket_booking?schema=public";

const VALID_SYNTHETIC_JWT_SECRET =
  "synthetic-test-jwt-secret-with-32-plus-bytes";

type AnyAsyncMock = Mock<(...args: unknown[]) => Promise<unknown>>;

interface MockPrismaClient {
  user: {
    findUnique: AnyAsyncMock;
    update: AnyAsyncMock;
  };
  $disconnect: Mock<() => Promise<void>>;
}

interface RunScriptOptions {
  emailArg?: string;
  databaseUrl?: string;
  expectPrismaInit?: boolean;
  mockPrisma?: MockPrismaClient;
}

describe("Administrator promotion script safeguards", () => {
  const originalEnv = process.env;
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;

  afterEach(() => {
    process.env = originalEnv;
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
    vi.restoreAllMocks();
    vi.doUnmock("dotenv/config");
    vi.doUnmock("../src/lib/prisma.js");
    vi.resetModules();
  });

  function createMockPrisma(
    overrides: Partial<MockPrismaClient> = {}
  ): MockPrismaClient {
    return {
      user: {
        findUnique: vi.fn(),
        update: vi.fn(),
        ...overrides.user,
      },
      $disconnect:
        overrides.$disconnect ?? vi.fn().mockResolvedValue(undefined),
    };
  }

  async function runPromoteAdminScript({
    emailArg,
    databaseUrl = VALID_DEV_DATABASE_URL,
    expectPrismaInit = true,
    mockPrisma = createMockPrisma(),
  }: RunScriptOptions) {
    let disconnectResolved = false;
    const originalDisconnect = mockPrisma.$disconnect;
    mockPrisma.$disconnect = vi.fn(async () => {
      try {
        return await originalDisconnect();
      } finally {
        disconnectResolved = true;
      }
    });

    const prismaModuleSpy = vi.fn(() => ({ prisma: mockPrisma }));

    vi.resetModules();
    vi.doMock("dotenv/config", () => ({}));
    vi.doMock("../src/lib/prisma.js", () => prismaModuleSpy());

    process.env = {
      ...originalEnv,
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      JWT_SECRET: VALID_SYNTHETIC_JWT_SECRET,
    };
    process.argv =
      emailArg === undefined
        ? ["node", "promote-admin.ts"]
        : ["node", "promote-admin.ts", emailArg];
    process.exitCode = undefined;

    const logSpy = vi
      .spyOn(console, "log")
      .mockImplementation(() => {});
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await import("../src/scripts/promote-admin.js");

    await vi.waitFor(() => {
      if (expectPrismaInit) {
        expect(disconnectResolved).toBe(true);
      }

      const settledAsError =
        errorSpy.mock.calls.length > 0 && process.exitCode === 1;
      const settledAsSuccess =
        expectPrismaInit &&
        disconnectResolved &&
        logSpy.mock.calls.length > 0 &&
        process.exitCode === undefined;

      expect(settledAsError || settledAsSuccess).toBe(true);
    });

    // Yield macrotask turn so any trailing microtask inside main().catch() completes cleanly.
    await new Promise((resolve) => setImmediate(resolve));

    return {
      mockPrisma,
      prismaModuleSpy,
      logSpy,
      errorSpy,
      exitCode: process.exitCode,
    };
  }

  it.each([
    ["missing email argument", undefined],
    ["blank email argument", "   "],
    ["invalid email format", "not-an-email"],
  ])(
    "rejects %s without initializing Prisma or setting success",
    async (_label, emailArg) => {
      const result = await runPromoteAdminScript({
        emailArg,
        expectPrismaInit: false,
      });

      expect(result.exitCode).toBe(1);
      expect(result.errorSpy).toHaveBeenCalledWith(
        "Usage: npm run admin:promote -- user@example.com"
      );
      expect(result.prismaModuleSpy).not.toHaveBeenCalled();
      expect(result.mockPrisma.user.findUnique).not.toHaveBeenCalled();
      expect(result.mockPrisma.user.update).not.toHaveBeenCalled();
      expect(result.mockPrisma.$disconnect).not.toHaveBeenCalled();
    }
  );

  it.each([
    [
      "disallowed database host",
      "postgresql://synthetic_user:synthetic_pass@db.example.com:5432/event_ticket_booking?schema=public",
    ],
    [
      "localhost hostname instead of 127.0.0.1",
      "postgresql://synthetic_user:synthetic_pass@localhost:5432/event_ticket_booking?schema=public",
    ],
    [
      "incorrect database name",
      "postgresql://synthetic_user:synthetic_pass@127.0.0.1:5432/other_database?schema=public",
    ],
    [
      "test schema target",
      "postgresql://synthetic_user:synthetic_pass@127.0.0.1:5432/event_ticket_booking?schema=test",
    ],
    [
      "non-public custom schema target",
      "postgresql://synthetic_user:synthetic_pass@127.0.0.1:5432/event_ticket_booking?schema=staging",
    ],
  ])(
    "rejects %s before connecting to the database",
    async (_label, databaseUrl) => {
      const result = await runPromoteAdminScript({
        emailArg: "user@example.com",
        databaseUrl,
        expectPrismaInit: false,
      });

      expect(result.exitCode).toBe(1);
      expect(result.errorSpy).toHaveBeenCalledWith(
        "Admin provisioning requires the local development database"
      );
      expect(result.prismaModuleSpy).not.toHaveBeenCalled();
      expect(result.mockPrisma.user.findUnique).not.toHaveBeenCalled();
      expect(result.mockPrisma.user.update).not.toHaveBeenCalled();
      expect(result.mockPrisma.$disconnect).not.toHaveBeenCalled();
    }
  );

  it("reports user not found, skips update, disconnects Prisma, and sets exitCode to 1", async () => {
    const mockPrisma = createMockPrisma({
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        update: vi.fn(),
      },
    });

    const result = await runPromoteAdminScript({
      emailArg: "MissingUser@Example.com",
      mockPrisma,
    });

    expect(result.mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "missinguser@example.com" },
      select: { id: true, email: true, role: true },
    });
    expect(result.mockPrisma.user.update).not.toHaveBeenCalled();
    expect(result.mockPrisma.$disconnect).toHaveBeenCalledTimes(1);
    expect(result.errorSpy).toHaveBeenCalledWith(
      "User not found. Register the account first."
    );
    expect(result.exitCode).toBe(1);
  });

  it("leaves an existing administrator unchanged and disconnects cleanly", async () => {
    const mockPrisma = createMockPrisma({
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "admin-42",
          email: "existing-admin@example.com",
          role: "ADMIN",
        }),
        update: vi.fn(),
      },
    });

    const result = await runPromoteAdminScript({
      emailArg: "  EXISTING-ADMIN@Example.com ",
      mockPrisma,
    });

    expect(result.mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "existing-admin@example.com" },
      select: { id: true, email: true, role: true },
    });
    expect(result.mockPrisma.user.update).not.toHaveBeenCalled();
    expect(result.mockPrisma.$disconnect).toHaveBeenCalledTimes(1);
    expect(result.logSpy).toHaveBeenCalledWith(
      "User is already an administrator."
    );
    expect(result.errorSpy).not.toHaveBeenCalled();
    expect(result.exitCode).toBeUndefined();
  });

  it("promotes only the matched regular user to ADMIN and disconnects cleanly", async () => {
    const mockPrisma = createMockPrisma({
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "user-99",
          email: "member@example.com",
          role: "USER",
        }),
        update: vi.fn().mockResolvedValue({
          email: "member@example.com",
          role: "ADMIN",
        }),
      },
    });

    const result = await runPromoteAdminScript({
      emailArg: "Member@Example.com",
      mockPrisma,
    });

    expect(result.mockPrisma.user.update).toHaveBeenCalledTimes(1);
    expect(result.mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-99" },
      data: { role: "ADMIN" },
      select: { email: true, role: true },
    });
    expect(result.mockPrisma.$disconnect).toHaveBeenCalledTimes(1);
    expect(result.logSpy).toHaveBeenCalledWith(
      "Administrator provisioned successfully."
    );
    expect(result.logSpy).toHaveBeenCalledWith({
      email: "member@example.com",
      role: "ADMIN",
    });
    expect(result.errorSpy).not.toHaveBeenCalled();
    expect(result.exitCode).toBeUndefined();
  });

  it("disconnects Prisma and sets exitCode to 1 when a database operation fails", async () => {
    const mockPrisma = createMockPrisma({
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "user-55",
          email: "target@example.com",
          role: "USER",
        }),
        update: vi
          .fn()
          .mockRejectedValue(new Error("Simulated update failure")),
      },
    });

    const result = await runPromoteAdminScript({
      emailArg: "target@example.com",
      mockPrisma,
    });

    expect(result.mockPrisma.user.update).toHaveBeenCalledTimes(1);
    expect(result.mockPrisma.$disconnect).toHaveBeenCalledTimes(1);
    expect(result.errorSpy).toHaveBeenCalledWith("Simulated update failure");
    expect(result.exitCode).toBe(1);
  });
});
