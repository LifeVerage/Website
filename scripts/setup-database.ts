import { readFileSync } from "node:fs";
import type { Connection } from "mysql2/promise";

export async function setUpDatabase(connection: Connection, sample: boolean) {
  const [tables] = await connection.query("show tables");
  if ((tables as unknown[]).length) throw new Error("This database already has tables. Nothing was changed.");
  await connection.query(readFileSync("database/schema.sql", "utf8"));
  if (sample) await connection.query(readFileSync("database/seed.sql", "utf8"));
}
