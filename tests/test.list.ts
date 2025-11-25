process.env.NODE_ENV = "test";

// Imports
import { test } from "@playwright/test";
import dotenvFlow from "dotenv-flow";

// Shared test interfaces
export interface ApiResponse {
  error: string | null;
  data?: unknown;
  message?: string;
  [key: string]: unknown;
}

// Project imports
import health from "./health.test";
import auth from "./auth.test";
import vessels from "./vessels.test";

dotenvFlow.config();

test.describe(health);
test.describe.serial("Auth", auth);
test.describe.serial("Vessels", vessels);
