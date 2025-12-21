// Imports
import express, { Application } from "express";
import dotenvFlow from "dotenv-flow";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import type { Server } from "http";

// Project imports
import routes from "./routes";
import { uploadsPaths } from "./utils/upload";
import { testConnection, disconnect } from "./repository/database";
import { setupDocs } from "./utils/documentation";

dotenvFlow.config();

// create express application
const app: Application = express();

// Trust proxy headers from Render.com (required for correct req.protocol behind reverse proxy)
app.set("trust proxy", true);

export function startServer(): void {
  // setup security headers
  app.use(helmet());

  // setup CORS policy
  setupCors();

  // json body parser
  app.use(express.json());

  // Serve uploaded files (images and 3D objects) with safe headers
  app.use(
    "/api-ship-3d/uploads",
    express.static(uploadsPaths.base, {
      setHeaders: (res, _filePath) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Referrer-Policy", "no-referrer");
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        // Cache long-lived since filenames are unique/timestamped
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    })
  );

  // cookie parser
  app.use(cookieParser());

  // bind routes to the app
  app.use("/api-ship-3d", routes);

  // Docs
  setupDocs(app);

  //test connection by first connecting and then disconnecting to the db
  testConnection().catch((error) => {
    console.error("Database connection failed:", error);
  });

  // start the server and get port from .env
  const PORT: number = parseInt(process.env.PORT as string);
  const server: Server = app.listen(PORT, function (): void {
    console.warn("Server is running");
  });

  // Shutdown handlers
  const shutdown = async (signal: string): Promise<void> => {
    console.warn(`${signal} received, closing server...`);

    // Stop accepting new connections
    server.close(() => {
      console.warn("HTTP server closed");
    });

    // Close database connection
    await disconnect();

    console.warn("Shutdown complete");
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

/**
 * setup CORS policy
 */
function setupCors(): void {
  app.use(
    cors({
      origin: process.env.FRONTEND_URL, // Allow requests from the frontend
      methods: ["GET", "HEAD", "PUT", "OPTIONS", "PATCH", "POST", "DELETE"],
      allowedHeaders: [
        "Origin",
        "X-Requested-With",
        "Content-Type",
        "Accept",
        "Authorization",
      ],
      credentials: true,
      optionsSuccessStatus: 200,
      maxAge: 86400, // Cache preflight response for 24 hours
    })
  );
}
