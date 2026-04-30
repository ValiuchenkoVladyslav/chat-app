import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "~/env";

export const pg = drizzle(env.PG_URL);

export * from "drizzle-orm/sql";
export * from "./schema";
