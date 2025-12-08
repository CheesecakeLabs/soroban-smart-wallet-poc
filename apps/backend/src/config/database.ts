import Database from "better-sqlite3";
import { readdirSync, readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const databasePath =
  process.env.DATABASE_PATH || path.join(__dirname, "../../database.sqlite");

let db: Database.Database | null = null;

/**
 * Get or create the SQLite database connection
 */
export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(databasePath);

    // Enable foreign keys
    db.pragma("foreign_keys = ON");

    // Enable WAL mode for better concurrency
    db.pragma("journal_mode = WAL");

    if (process.env.NODE_ENV === "development") {
      console.log(`✅ SQLite database connected: ${databasePath}`);
    }
  }

  return db;
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    if (process.env.NODE_ENV === "development") {
      console.log("✅ Database connection closed");
    }
  }
}

/**
 * Initialize the database (run migrations)
 */
export function initializeDatabase(): void {
  const database = getDatabase();

  // Check if migrations table exists
  const migrationsTableExists = database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='_migrations'"
    )
    .get();

  if (!migrationsTableExists) {
    // Create migrations tracking table
    database.exec(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }
}

/**
 * Check if a migration has been executed
 */
export function isMigrationExecuted(migrationName: string): boolean {
  const database = getDatabase();
  const result = database
    .prepare("SELECT name FROM _migrations WHERE name = ?")
    .get(migrationName);
  return !!result;
}

/**
 * Mark a migration as executed
 */
export function markMigrationExecuted(migrationName: string): void {
  const database = getDatabase();
  database
    .prepare("INSERT INTO _migrations (name) VALUES (?)")
    .run(migrationName);
}

/**
 * Run all pending migrations
 */
export function runMigrations(): void {
  const database = getDatabase();
  const migrationsDir = path.join(__dirname, "../migrations");

  try {
    // Get all SQL migration files
    const migrationFiles = readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    if (migrationFiles.length === 0) {
      if (process.env.NODE_ENV === "development") {
        console.log("ℹ️  No migration files found");
      }
      return;
    }

    let executedCount = 0;

    for (const file of migrationFiles) {
      const migrationName = file.replace(".sql", "");

      if (isMigrationExecuted(migrationName)) {
        if (process.env.NODE_ENV === "development") {
          console.log(`⏭️  Skipping ${migrationName} (already executed)`);
        }
        continue;
      }

      console.log(`🔄 Running migration: ${migrationName}...`);

      const sql = readFileSync(path.join(migrationsDir, file), "utf-8");

      // Execute migration in a transaction
      const transaction = database.transaction(() => {
        database.exec(sql);
        markMigrationExecuted(migrationName);
      });

      transaction();
      executedCount++;
      console.log(`✅ Migration ${migrationName} executed successfully`);
    }

    if (executedCount === 0) {
      if (process.env.NODE_ENV === "development") {
        console.log("✅ No pending migrations");
      }
    } else {
      console.log(`✅ Executed ${executedCount} migration(s)`);
    }
  } catch (error) {
    console.error("❌ Error running migrations:", error);
    throw error;
  }
}
