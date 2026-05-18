import { styleText } from "node:util";
import { context, trace } from "@opentelemetry/api";
import { observability, toCHDate } from "~/clickhouse";

import { VERSION } from "~/env";

export namespace Log {
   export async function info(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.info(
         `${timestamp} [${VERSION}]${traceId ? ` (${traceId})` : ""} INFO: ${message}`,
         styleText(
            "gray",
            new Error().stack?.replace("Error", "") ?? "UNKNOWN STACK",
         ),
      );

      return observability.writeLog("INFO", timestamp, message, traceId);
   }

   export async function warn(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.warn(
         styleText(
            "yellow",
            `${timestamp} [${VERSION}]${traceId ? ` (${traceId})` : ""} WARN: ${message}`,
         ),
         styleText(
            "gray",
            new Error().stack?.replace("Error", "") ?? "UNKNOWN STACK",
         ),
      );

      return observability.writeLog("WARNING", timestamp, message, traceId);
   }

   export async function error(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.error(
         styleText(
            "red",
            `${timestamp} [${VERSION}]${traceId ? ` (${traceId})` : ""} ERROR: ${message}`,
         ),
         styleText(
            "gray",
            new Error().stack?.replace("Error", "") ?? "UNKNOWN STACK",
         ),
      );

      return observability.writeLog(
         "UNEXPECTED_ERROR",
         timestamp,
         message,
         traceId,
      );
   }
}
