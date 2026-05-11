import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "~/env";

export const pg = drizzle(env.PG_URL, {
   logger: true,
});

export * from "drizzle-orm/sql";
export * from "./schema";
