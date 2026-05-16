import { instrumentDrizzleClient } from "@kubiks/otel-drizzle";
import { drizzle } from "drizzle-orm/bun-sql";
import { env } from "~/env";

export const pg = drizzle(env.PG_URL);

instrumentDrizzleClient(pg);

export * from "@repo/postgres";
export * from "drizzle-orm/sql";
