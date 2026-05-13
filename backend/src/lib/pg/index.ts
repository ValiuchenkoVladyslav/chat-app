import { instrumentDrizzleClient } from "@kubiks/otel-drizzle";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "~/env";

export const pg = drizzle(env.PG_URL);

instrumentDrizzleClient(pg);

export * from "drizzle-orm/sql";
export * from "~/pg/schema";
