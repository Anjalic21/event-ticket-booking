import { z } from "zod";

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  ),
});

export type RegisterInput = z.infer<typeof registerSchema>;
