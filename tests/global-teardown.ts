// Global teardown for Playwright tests
// This runs once after all tests to clean up test data

import dotenvFlow from "dotenv-flow";
import { connect, disconnect } from "../src/repository/database";
import { userModel } from "../src/models/userModel";
import { vesselModel } from "../src/models/vesselModel";

// Load environment variables for test
process.env.NODE_ENV = "test";
dotenvFlow.config();

async function globalTeardown(): Promise<void> {
  // Skip cleanup on CI since parallel jobs would interfere with each other
  if (process.env.CI) {
    console.log("⏭️  Skipping teardown on CI");
    return;
  }

  try {
    console.log("Cleaning up test data...");

    // Connect to database
    await connect();

    // Delete all test users (both super and regular)
    await userModel.deleteMany({});
    console.log("✅ Cleaned up test users");

    // Delete all test vessels
    await vesselModel.deleteMany({});
    console.log("✅ Cleaned up test vessels");

    // Disconnect
    await disconnect();

    console.log("✅ Test cleanup complete!");
  } catch (error) {
    console.error("❌ Error in global teardown:", error);
    await disconnect();
    throw error;
  }
}

export default globalTeardown;
