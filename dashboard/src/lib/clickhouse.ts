import "server-only";

import { createClient } from "@clickhouse/client";
import { Observability } from "@repo/clickhouse/observability";
import { env, SERVICE_NAME, VERSION } from "~/env";

const ch = createClient({
   url: env.CLICKHOUSE_URL,
   username: env.CLICKHOUSE_USER,
   password: env.CLICKHOUSE_PASSWORD,

   compression: {
      request: true,
   },
});

export const observability = new Observability(ch, SERVICE_NAME, VERSION);

export { toCHDate } from "@repo/clickhouse/util";
