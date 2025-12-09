// Cleanup script for CI - clears test database before running tests
// Ensures each GitHub Actions matrix job gets a clean database

import dotenvFlow from "dotenv-flow";
import { connect, disconnect } from "../src/repository/database";
import { userModel } from "../src/models/userModel";
import { vesselModel } from "../src/models/vesselModel";

// Load environment variables for test
process.env.NODE_ENV = "test";
dotenvFlow.config();

/**
 * Clean up test database by removing all users and vessels
 * @returns Promise that resolves when cleanup is complete
 */
export async function cleanupTestDb(): Promise<void> {
  try {
    console.log("🧹 Cleaning up test database...");

    // Connect to database
    await connect();

    // Delete all test users
    const usersDeleted = await userModel.deleteMany({});
    console.log(`✅ Deleted ${usersDeleted.deletedCount} test users`);

    // Delete all test vessels
    const vesselsDeleted = await vesselModel.deleteMany({});
    console.log(`✅ Deleted ${vesselsDeleted.deletedCount} test vessels`);

    // Disconnect
    await disconnect();

    console.log("✅ Database cleanup complete!");

    // Wait 15 seconds to ensure all parallel jobs have finished cleaning
    console.log(
      "⏳ Waiting 15 seconds for all parallel jobs to complete cleanup..."
    );
    await new Promise((resolve) => setTimeout(resolve, 15000));
    console.log("✅ Ready to start tests!");
  } catch (error) {
    console.error("❌ Error during database cleanup:", error);
    await disconnect();
    throw error;
  }
}

/**
 * CLI entry point
 */
async function main(): Promise<void> {
  try {
    await cleanupTestDb();
  } catch (error) {
    console.error("Failed to clean test database:", error);
    process.exit(1);
  }
}

// Run the script if called directly
if (require.main === module) {
  void main();
}
