import {
  closeDatabase,
  initializeDatabase,
  runMigrations,
} from "../config/database";

async function main() {
  try {
    console.log("Initializing database...");
    initializeDatabase();
    runMigrations();
    closeDatabase();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error running migrations:", error);
    closeDatabase();
    process.exit(1);
  }
}

main();
