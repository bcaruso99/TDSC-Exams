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
    
    // Test if we can access our main tables (basic schema validation)
    await db.execute(sql`SELECT COUNT(*) FROM users LIMIT 1`);
    
    console.log("Database connection and schema validation successful");
  } catch (error: any) {
    console.error("Database validation failed:", error.message);
    
    // Provide more specific error messages
    if (error.message.includes('ENOTFOUND')) {
      throw new Error("Database host not found. Check DATABASE_URL hostname.");
    } else if (error.message.includes('authentication')) {
      throw new Error("Database authentication failed. Check DATABASE_URL credentials.");
    } else if (error.message.includes('does not exist')) {
      throw new Error("Database schema not found. Run database migrations first.");
    } else if (error.message.includes('timeout')) {
      throw new Error("Database connection timeout. Check network connectivity.");
    } else {
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }
}