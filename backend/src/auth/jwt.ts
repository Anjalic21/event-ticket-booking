import jwt from "jsonwebtoken";
import "dotenv/config";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET is missing or too short");
  }

  return secret;
}

export function generateToken(userId: string): string {
  return jwt.sign(
    {},
    getJwtSecret(),
    {
      subject: userId,
      algorithm: "HS256",
      expiresIn: "1h",
      issuer: "event-ticket-booking",
      audience: "event-ticket-booking-api",
    }
  );
}

export function verifyToken(token: string): string {
  const payload = jwt.verify(token, getJwtSecret(), {
    algorithms: ["HS256"],
    issuer: "event-ticket-booking",
    audience: "event-ticket-booking-api",
  });

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    !payload.sub ||
    typeof payload.exp !== "number"
  ) {
    throw new Error("Invalid token payload");
  }

  return payload.sub;
}
