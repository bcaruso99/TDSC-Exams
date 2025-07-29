import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { sql } from 'drizzle-orm';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });

// Database connection validation
export async function validateDatabaseConnection(): Promise<void> {
  try {
    // Test basic connection with a simple query
    await db.execute(sql`SELECT 1 as test`);
    
    // Check if tables exist, if not, we'll run push to create them
    try {
      await db.execute(sql`SELECT COUNT(*) FROM users LIMIT 1`);
      console.log("Database connection and schema validation successful");
    } catch (schemaError: any) {
      if (schemaError.message.includes('does not exist') || schemaError.message.includes('relation')) {
        console.log("Database schema not found, tables need to be created");
        // This is expected on first run - tables will be created by db:push
        throw new Error("Database schema not found. Run 'npm run db:push' to create tables.");
      } else {
        throw schemaError;
      }
    }
    
  } catch (error: any) {
    console.error("Database validation failed:", error.message);
    
    // Handle Neon-specific errors
    if (error.message.includes('endpoint has been disabled')) {
      throw new Error("Neon database endpoint is disabled. The database may need to be reactivated or recreated.");
    } else if (error.message.includes('ENOTFOUND')) {
      throw new Error("Database host not found. Check DATABASE_URL hostname.");
    } else if (error.message.includes('authentication')) {
      throw new Error("Database authentication failed. Check DATABASE_URL credentials.");
    } else if (error.message.includes('does not exist') || error.message.includes('relation')) {
      throw new Error("Database schema not found. Run 'npm run db:push' to create tables.");
    } else if (error.message.includes('timeout')) {
      throw new Error("Database connection timeout. Check network connectivity.");
    } else {
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }
}