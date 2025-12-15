// Global setup for Playwright tests
// This runs once before all tests to ensure super admin users exist

import bcrypt from "bcrypt";
import dotenvFlow from "dotenv-flow";
import { connect, disconnect } from "../src/repository/database";
import { userModel } from "../src/models/userModel";

// Load environment variables for test
process.env.NODE_ENV = "test";
dotenvFlow.config();

async function globalSetup(): Promise<void> {
  try {
    console.log("Setting up test environment...");

    // Connect to database once
    await connect();

    // Create the default super admin user (used by all tests)
    await createSuperInDb({
      name: "Test Super",
      email: "super@example.com",
      password: "Super123!",
    });

    console.log("✅ Default super admin user ready");

    // Create super admin users for each Playwright worker to avoid conflicts
    // Playwright is set up to use 7 workers increase if more is needed
    // Github Actions uses 3 workers, excess workers is no problem :D
    const workerCount = 7;

    for (let i = 0; i < workerCount; i++) {
      await createSuperInDb({
        name: `Test Super Worker ${i}`,
        email: `super-worker-${i}@example.com`,
        password: "Super123!",
      });
    }

    console.log(`✅ Created ${workerCount} worker-specific super admin users`);

    // Disconnect once after all users are created
    await disconnect();

    console.log("✅ Test environment setup complete!");
  } catch (error) {
    console.error("❌ Error in global setup:", error);
    await disconnect();
    throw error;
  }
}

/**
 * Helper to create super admin user using existing connection
 * Uses findOneAndUpdate with upsert to avoid race conditions
 */
async function createSuperInDb(options: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  // Hash password
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(options.password, salt);

  // Use upsert to atomically create or update the user
  await userModel.findOneAndUpdate(
    { email: options.email },
    {
      $setOnInsert: {
        name: options.name,
        email: options.email,
        password: hashedPassword,
        role: "super",
      },
    },
    { upsert: true }
  );
}

export default globalSetup;
