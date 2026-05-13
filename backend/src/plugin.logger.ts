import { ORPCError, onError } from "@orpc/server";
import type {
   StandardHandlerOptions,
   StandardHandlerPlugin,
} from "@orpc/server/standard";
import { Log } from "~/clickhouse/observability";

export class LoggerPlugin implements StandardHandlerPlugin<object> {
   init(options: StandardHandlerOptions<object>) {
      options.interceptors ??= [];

      options.interceptors.push(
         onError((err) => {
            if (err instanceof ORPCError) {
               if (err.code >= 500 || !err.defined) {
                  Log.error(err.message);
               }

               return;
            }

            Log.error(err instanceof Error ? err.message : "unknown error");
         }),
      );
   }
}
