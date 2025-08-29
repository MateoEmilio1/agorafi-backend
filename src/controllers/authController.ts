import {
  Request,
  Response,
  NextFunction,
  RequestHandler,
  CookieOptions,
} from "express";
import prisma from "../prisma";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { sendOtpEmail } from "../utils/email";

const OTP_EXPIRATION_MINUTES = 5;

const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// 🍪 Configuración dinámica de cookie según entorno
const getCookieOptions = (): CookieOptions => {
  const env = process.env.APP_ENV;
  const isProductionLike = env === "production" || env === "staging";

  return {
    httpOnly: true,
    secure: isProductionLike, // requiere HTTPS
    sameSite: isProductionLike ? "none" : "lax",
    maxAge: 1000 * 60 * 60 * 24, // 1 día
  };
};

export const requestOtp: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Email is required" });
      return;
    }

    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        role: Role.CLIENT,
      },
    });

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MINUTES * 60000);

    await prisma.otp.create({
      data: {
        email,
        code,
        expiresAt,
      },
    });

    await sendOtpEmail(email, code);

    res.status(200).json({ message: "OTP sent", otp: code });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: message });
  }
};

export const verifyOtp: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({ error: "Email y código OTP son requeridos" });
      return;
    }

    const otpRecord = await prisma.otp.findFirst({
      where: { email, code: otp },
    });

    if (!otpRecord) {
      res.status(400).json({ error: "Código OTP inválido" });
      return;
    }

    if (new Date() > otpRecord.expiresAt) {
      res.status(400).json({ error: "OTP expirado" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(404).json({ error: "Usuario no registrado" });
      return;
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    await prisma.otp.deleteMany({
      where: {
        email: {
          equals: email,
          mode: "insensitive",
        },
        createdAt: {
          lte: otpRecord.createdAt,
        },
      },
    });

    res.cookie("authToken", token, getCookieOptions());

    res.status(200).json({
      message: "Autenticación exitosa",
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ error: message });
  }
};

export const validateToken = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const token = req.cookies.authToken;

    if (!token) {
      return res.status(401).json({ error: "Token no proporcionado" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      role: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    return res.status(200).json({
      message: "Token válido",
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(401).json({ error: "Token inválido o expirado" });
  }
};

export const logoutUser = (req: Request, res: Response): void => {
  const cookieOptions = getCookieOptions();

  res.clearCookie("authToken", cookieOptions);

  res.status(200).json({ message: "Sesión cerrada correctamente" });
};
