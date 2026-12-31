// A throwaway MySQL server for trying the site and for the tests. It starts with the sample toolkits
// and forgets everything when it stops. The first start downloads MySQL.
import { createDB } from "mysql-memory-server";
import { createConnection } from "mysql2/promise";
import { setUpDatabase } from "./setup-database";

const target = new URL(process.env.DATABASE_URL ?? "mysql://root@127.0.0.1:3307/lifeverage");
if (!["127.0.0.1", "localhost"].includes(target.hostname)) {
  console.error("DATABASE_URL points to another computer. The local database only runs on 127.0.0.1.");
  process.exit(1);
}

async function main() {
  const server = await createDB({ version: "8.4.x", port: Number(target.port || 3306), dbName: target.pathname.slice(1), username: target.username || "root", logLevel: "ERROR" });
  const connection = await createConnection({ uri: target.href, multipleStatements: true });
  await setUpDatabase(connection, true);
  await connection.end();
  console.log(`MySQL ${server.mysql.version} is ready on port ${server.port}. Stop it with Ctrl+C.`);
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => void server.stop().finally(() => process.exit(0)));
}

main().catch((error: Error) => {
  console.error(error);
  process.exit(1);
});
