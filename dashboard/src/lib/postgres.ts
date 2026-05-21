import "server-only";

import { drizzle } from "drizzle-orm/bun-sql";
import { env } from "~/env";

export const pg = drizzle(env.PG_URL);

export * from "@repo/postgres";
export * from "drizzle-orm/sql";
