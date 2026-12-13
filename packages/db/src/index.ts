import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgres://opengame:opengame_dev@localhost:5432/opengame";

const globalForDb = globalThis as unknown as {
  __ogSql?: postgres.Sql;
};

const sql =
  globalForDb.__ogSql ??
  postgres(connectionString, {
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__ogSql = sql;
}

export const db = drizzle(sql, { schema });
export * from "./schema";
