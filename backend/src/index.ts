import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "path";
import { config, tmdbEnabled } from "./lib/config";
import { authRouter } from "./routes/auth";
import { watchingRouter } from "./routes/watching";
import { castRouter } from "./routes/cast";
import { imagesRouter } from "./routes/images";

const app = express();

// We sit behind Nginx Proxy Manager - trust the X-Forwarded-* headers so
// secure cookies and client IPs (for rate limiting) work correctly.
app.set("trust proxy", 1);

app.use(express.json());
app.use(cookieParser());

if (!config.isProduction) {
  // In dev the frontend runs on a separate Vite port, so allow it through CORS.
  app.use(cors({ origin: "http://localhost:5173", credentials: true }));
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please wait a few minutes." },
});
app.use("/api/auth/login", loginLimiter);

app.use("/api/auth", authRouter);
app.use("/api", watchingRouter);
app.use("/api", castRouter);
app.use("/api", imagesRouter);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, tmdbEnrichmentEnabled: tmdbEnabled });
});

// Serve the built frontend in production.
const frontendDist = path.join(__dirname, "..", "public");
app.use(express.static(frontendDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(frontendDist, "index.html"));
});

app.listen(config.port, () => {
  console.log(`Jellyfin Watch Companion backend listening on port ${config.port}`);
  console.log(`Jellyfin server: ${config.jellyfinUrl}`);
  console.log(`TMDB enrichment: ${tmdbEnabled ? "enabled" : "disabled (set TMDB_API_KEY)"}`);
});
