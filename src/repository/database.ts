// Imports
import mongoose from "mongoose";

let isConnected = false;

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

// Connect to db function with connection pooling
export async function connect(): Promise<void> {
  try {
    // If already connected and connection is ready, return early
    if (isConnected && (mongoose.connection.readyState as number) === 1) {
      return;
    }

    // If connection is in progress, wait for it
    if ((mongoose.connection.readyState as number) === 2) {
      // connecting
      await new Promise((resolve) => {
        mongoose.connection.once("connected", resolve);
      });
      isConnected = true;
      return;
    }

    const dbHost = process.env.DBHOST ?? "";
    if (!dbHost) {
      throw new Error("DBHOST not found in env");
    }

    await mongoose.connect(dbHost, {
      maxPoolSize: 20,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    if (mongoose.connection.db) {
      await mongoose.connection.db.admin().command({ ping: 1 });
      isConnected = true;
      // console.log("Database connection successful");
    } else {
      throw new Error("Database connection failed");
    }
  } catch (error) {
    isConnected = false;
    console.error("Error connecting to database: ", error);
    throw error;
  }
}

// Disconnect from db function
export async function disconnect(): Promise<void> {
  try {
    if (!isConnected) {
      return;
    }
    await mongoose.disconnect();
    isConnected = false;
    // console.log("Database disconnected");
  } catch (error) {
    console.error("Error disconnecting from database: ", error);
  }
}
