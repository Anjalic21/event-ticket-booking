import { Router } from "express";
import { Prisma } from "@prisma/client";
import { registerSchema } from "./auth.schema.js";
import { registerUser } from "./auth.service.js";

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
