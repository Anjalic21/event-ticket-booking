import type { RequestHandler } from "express";

export const requireAdmin: RequestHandler = (
  _req,
  res,
  next
) => {
  const user = res.locals.user;

  if (!user) {
    res.status(401).json({
      message: "Authentication required",
    });
    return;
  }

  if (user.role !== "ADMIN") {
    res.status(403).json({
      message: "Admin access required",
    });
    return;
  }

  next();
};
