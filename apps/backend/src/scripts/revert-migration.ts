import { readdirSync } from "fs";
import { dirname,join } from "path";
import { fileURLToPath } from "url";

import {
  closeDatabase,
  getDatabase,
  initializeDatabase,
  isMigrationExecuted,
} from "../config/database";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function revertLastMigration() {
  try {
    console.log("Initializing database...");
    initializeDatabase();

    getDatabase(); // Ensure database is initialized
    const migrationsDir = join(__dirname, "../migrations");

    // Get all SQL migration files in reverse order
    const migrationFiles = readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort()
      .reverse();

    // Find the last executed migration
    for (const file of migrationFiles) {
      const migrationName = file.replace(".sql", "");

      if (isMigrationExecuted(migrationName)) {
        console.log(
          `⚠️  Warning: Reverting migrations is not fully automated.`
        );
        console.log(`   Last executed migration: ${migrationName}`);
        console.log(`   Please manually revert the changes if needed.`);
        closeDatabase();
        process.exit(0);
      }
    }

    console.log("✅ No executed migrations found");
    closeDatabase();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error reverting migration:", error);
    closeDatabase();
    process.exit(1);
  }
}

revertLastMigration();
