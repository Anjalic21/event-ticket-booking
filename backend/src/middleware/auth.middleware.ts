import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";
import { verifyToken } from "../auth/jwt.js";

export const authenticate: RequestHandler = async (
  req,
  res,
  next
) => {
  const authorization = req.get("Authorization");
  const match = authorization?.match(/^Bearer +(\S+)$/i);

  if (!match) {
    res.status(401).json({
      message: "Authentication required",
    });
    return;
  }

  let userId: string;

  try {
    userId = verifyToken(match[1]);
  } catch {
    res.status(401).json({
      message: "Invalid or expired token",
    });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      res.status(401).json({
        message: "Invalid authentication",
      });
      return;
    }

    res.locals.user = user;
    next();
  } catch {
    res.status(500).json({
      message: "Unable to authenticate user",
    });
  }
};
