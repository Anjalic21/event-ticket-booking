import { authenticate } from "../middleware/auth.middleware.js";
import { Router } from "express";
import { Prisma } from "@prisma/client";
import {
  registerSchema,
  loginSchema,
} from "./auth.schema.js";
import {
  registerUser,
  loginUser,
} from "./auth.service.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      message: "Invalid registration details",
    });
    return;
  }

  try {
    const user = await registerUser(result.data);

    res.status(201).json({
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "Email already registered",
      });
      return;
    }

    res.status(500).json({
      message: "Unable to register user",
    });
  }
});

authRouter.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      message: "Invalid login details",
    });
    return;
  }

  try {
    const loginResult = await loginUser(result.data);

    if (!loginResult) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    res.status(200).json({
      message: "Login successful",
      ...loginResult,
    });
  } catch {
    res.status(500).json({
      message: "Unable to log in",
    });
  }
});

authRouter.get("/me", authenticate, (_req, res) => {
  res.status(200).json({
    user: res.locals.user,
  });
});
