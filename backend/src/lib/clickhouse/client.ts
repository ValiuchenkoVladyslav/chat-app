import { createClient } from "@clickhouse/client";
import { env } from "~/env";

export const ch = createClient({
   url: env.CLICKHOUSE_URL,
   username: env.CLICKHOUSE_USER,
   password: env.CLICKHOUSE_PASSWORD,

   compression: {
      request: true,
   },
});

export function toCHDate(date: Date): string {
   return date.toISOString().replace("T", " ").replace("Z", "");
}
