// The only place that talks to MySQL. Used by the website, the scripts and the tests.
import { createPool, type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

export type Value = string | number | boolean | Date | null | (string | number)[];
export type Row = Record<string, unknown>;
type Runner = { query: PoolConnection["query"] };

const holder = globalThis as typeof globalThis & { lvPool?: Pool };

/**
 * MySQL 8 sends its public key before a password login without TLS. Accepting that key is safe only when
 * the server is on this same machine, where nobody can stand in between.
 */
export const connectionTarget = (uri: string) => ({ uri, allowPublicKeyRetrieval: ["127.0.0.1", "localhost"].includes(new URL(uri).hostname) });

function pool(): Pool {
  if (holder.lvPool) return holder.lvPool;
  const uri = process.env.DATABASE_URL?.trim();
  if (!uri) throw new Error("DATABASE_URL is not set. See docs/SETUP.md.");
  const created = createPool({
    ...connectionTarget(uri),
    connectionLimit: 5, // shared hosting allows only a few connections per database user
    maxIdle: 2,
    idleTimeout: 20_000, // shorter than the server's own limit, so it never hands us a dead connection
    enableKeepAlive: true,
    connectTimeout: 10_000,
    charset: "utf8mb4",
    timezone: "Z",
    stringifyObjects: true, // an object passed as a value can never turn into SQL
    typeCast(field, next) {
      switch (field.type) {
        case "TINY": {
          const value = field.string();
          return value === null ? null : value !== "0";
        }
        case "NEWDECIMAL": {
          const value = field.string();
          return value === null ? null : Number(value);
        }
        case "DATETIME":
        case "TIMESTAMP": {
          const value = field.string();
          return value === null ? null : new Date(`${value.replace(" ", "T")}Z`).toISOString();
        }
        case "DATE":
          return field.string();
        default:
          return next();
      }
    },
  });
  // Queued ahead of the caller's first query. Reads inside a transaction see the latest committed rows after a lock.
  created.on("connection", (connection) => {
    connection.query("set time_zone = '+00:00'");
    connection.query("set session transaction isolation level read committed");
  });
  holder.lvPool = created;
  return created;
}

export async function closeDb() {
  await holder.lvPool?.end();
  holder.lvPool = undefined;
}

const wrap = (get: () => Runner) => ({
  /** Every row. Values always go through `?` placeholders. */
  async rows<T = Row>(sql: string, values: Value[] = []): Promise<T[]> {
    const [rows] = await get().query<RowDataPacket[]>(sql, values);
    return rows as T[];
  },
  async one<T = Row>(sql: string, values: Value[] = []): Promise<T | null> {
    const [rows] = await get().query<RowDataPacket[]>(sql, values);
    return (rows[0] as T) ?? null;
  },
  /** Runs a write and returns how many rows it matched. */
  async run(sql: string, values: Value[] = []): Promise<number> {
    const [result] = await get().query<ResultSetHeader>(sql, values);
    return result.affectedRows;
  },
});
export type Db = ReturnType<typeof wrap>;

export const db: Db = wrap(pool);

const errno = (error: unknown) => (error as { errno?: number } | null)?.errno;

/** All or nothing. Repeats the work when MySQL picked it as the victim of a deadlock. */
export async function transaction<T>(work: (tx: Db) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const connection = await pool().getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(wrap(() => connection));
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback().catch(() => connection.destroy());
      if (errno(error) !== 1213 || attempt >= 4) throw error;
    } finally {
      connection.release();
    }
  }
}

/** What went wrong, for the few database errors that a person can fix. */
export function dbProblem(error: unknown): "duplicate" | "missing_link" | "invalid" | null {
  switch (errno(error)) {
    case 1062:
      return "duplicate";
    case 1452:
      return "missing_link";
    case 3819: // check constraint, MySQL
    case 4025: // check constraint, MariaDB
    case 1406: // too long
    case 1264: // out of range
      return "invalid";
    default:
      return null;
  }
}

const quote = (name: string) => {
  if (!/^[a-z_]+$/.test(name)) throw new Error(`Bad column name: ${name}`);
  return `\`${name}\``;
};
export function insertRow(on: Db, table: string, row: Record<string, Value>) {
  const keys = Object.keys(row);
  return on.run(`insert into ${quote(table)} (${keys.map(quote).join(", ")}) values (${keys.map(() => "?").join(", ")})`, Object.values(row));
}
export function updateRow(on: Db, table: string, id: string, patch: Record<string, Value>) {
  const keys = Object.keys(patch);
  return on.run(`update ${quote(table)} set ${keys.map((k) => `${quote(k)} = ?`).join(", ")} where id = ?`, [...Object.values(patch), id]);
}
