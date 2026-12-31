// Creates the tables in the empty database that DATABASE_URL points to.
// Usage: npm run db:setup               (tables only)
//        npm run db:setup -- --sample   (tables and the sample toolkits)
import { createConnection } from "mysql2/promise";
import { connectionTarget } from "../src/lib/db";
import { setUpDatabase } from "./setup-database";

async function main() {
  const uri = process.env.DATABASE_URL?.trim();
  if (!uri) throw new Error("Set DATABASE_URL in .env.local first.");
  const connection = await createConnection({ ...connectionTarget(uri), multipleStatements: true });
  try {
    await setUpDatabase(connection, process.argv.includes("--sample"));
  } finally {
    await connection.end();
  }
  console.log("The tables are ready.");
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
