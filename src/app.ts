import express, { Application } from "express";
import dotenvFlow from "dotenv-flow";
import routes from "./routes";
import cors from "cors";
import cookieParser from "cookie-parser";
import { testConnection } from "./repository/database";
import { setupDocs } from "./util/documentation";

dotenvFlow.config();

// create express application
const app: Application = express();

export function startServer(): void {
  // setup CORS policy
  setupCors();

  // json body parser
  app.use(express.json());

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
  app.listen(PORT, function (): void {
    console.warn("Server is running");
  });
}

/**
 * setup CORS policy
 */
function setupCors(): void {
  app.use(
    cors({
      origin: process.env.FRONTEND_URL, // Allow requests from the frontend
      // allow methods + headers + credentials
      methods: "GET,HEAD,PUT,OPTIONS,PATCH,POST,DELETE",
      allowedHeaders: ["Origin", "X-Requested-With", "Content-Type", "Accept"], // Allow specific headers
      credentials: true,
    })
  );
}
