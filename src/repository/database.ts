import mongoose from "mongoose";

/**
 * Test connection to the database
 */
export async function testConnection(): Promise<void> {
  try {
    await connect();
    await disconnect();
    // console.log("Database connection test successful");
  } catch (error) {
    console.error("Error testing connection to database: ", error);
  }
}

// Connect to db function
export async function connect(): Promise<void> {
  try {
    const dbHost = process.env.DBHOST ?? "";
    if (!dbHost) {
      throw new Error("DBHOST not found in env");
    }
    await mongoose.connect(dbHost);

    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().command({ ping: 1 });
      // console.log("Database connection successful");
    } else {
      throw new Error("Database connection failed");
    }
  } catch (error) {
    console.error("Error connecting to database: ", error);
  }
}

// Disconnect from db function
export async function disconnect(): Promise<void> {
  try {
    await mongoose.disconnect();
    // console.log("Database disconnected");
  } catch (error) {
    console.error("Error disconnecting from database: ", error);
  }
}
