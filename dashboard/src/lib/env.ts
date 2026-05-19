import "server-only";

import { object, string, url, enum as zEnum } from "zod/v4";

const envSchema = object({
   NODE_ENV: zEnum(["development", "production"]),

   PG_URL: url(),

   CLICKHOUSE_URL: url(),
   CLICKHOUSE_USER: string(),
   CLICKHOUSE_PASSWORD: string(),
});

export const env = Object.freeze(envSchema.parse(process.env));

export const SERVICE_NAME = "chat-dashboard";

export const VERSION =
   env.NODE_ENV === "development" ? "dashboard-dev" : "dashboard-alpha";
