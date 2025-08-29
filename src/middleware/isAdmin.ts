import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../prisma";
import { logger } from "../utils/logger";
import { AuthenticatedRequestWithUser } from "../types/AuthenticatedRequest";

export const isAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = req.cookies.authToken;

  if (!token) {
    logger.warn("Intento de acceso sin token", { ip: req.ip, path: req.path });
    res.status(401).json({ error: "Autenticación requerida" });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      email: string;
      role: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true },
    });

    if (!user || user.role !== "ADMIN") {
      logger.warn("Intento de acceso no autorizado", {
        userId: decoded.id,
        attemptedRoute: req.originalUrl,
      });
      res.status(403).json({ error: "Acceso denegado: solo administradores" });
      return;
    }

    // ✅ Inyectar el user completo para usarlo sin castear luego
    (req as AuthenticatedRequestWithUser).user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    logger.error("Error en verificación de admin", error);

    const message =
      error instanceof jwt.TokenExpiredError
        ? "Sesión expirada"
        : "Token inválido";

    res.status(401).json({ error: message });
  }
};
