// src/index.ts
import express from "express";
import dotenv from "dotenv";
import cors, { CorsOptions } from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// CORS básico con soporte por entorno (dev/staging/prod)
const getCorsOptions = (): CorsOptions => {
  const env = (process.env.APP_ENV || "development").toLowerCase();

  const allowedOriginsByEnv: Record<string, string[]> = {
    development: [process.env.FRONTEND_DEV_URL || "http://localhost:3000"],
    staging: [
      process.env.FRONTEND_STAGING_URL || "https://staging.example.com",
    ],
    production: [
      process.env.FRONTEND_PROD_URL || "https://example.com",
      "https://www.example.com",
    ],
  };

  const allowed = allowedOriginsByEnv[env] ?? [];

  return {
    credentials: true,
    origin(origin, callback) {
      // permitir tools como curl/postman (sin origin)
      if (!origin) return callback(null, true);
      if (allowed.includes(origin)) return callback(null, true);
      console.warn(`❌ CORS bloqueado para: ${origin}`);
      callback(new Error("Origen no permitido por CORS"));
    },
    optionsSuccessStatus: 200,
  };
};

app.use(cors(getCorsOptions()));
app.use(express.json());
app.use(cookieParser());

// Healthcheck
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Rutas de autenticación
app.use("/api/auth", authRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "Not Found" });
});

app.use(
  (
    err: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
);

app.listen(PORT, () => {
  console.log(`✅ API escuchando en http://localhost:${PORT}`);
});
