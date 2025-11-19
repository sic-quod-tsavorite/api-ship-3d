process.env.NODE_ENV = "test";

import mongoose from "mongoose";

import { test } from "@playwright/test";
import health from "./health.test";
import auth from "./auth.test";
import vessels from "./vessels.test";

import dotenvFlow from "dotenv-flow";

dotenvFlow.config();

test.describe(health);
test.describe.serial("Auth", auth);
test.describe.serial("Vessels", vessels);
