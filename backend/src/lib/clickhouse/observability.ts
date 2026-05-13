import { styleText } from "node:util";
import { context, trace } from "@opentelemetry/api";
import { ch, toCHDate } from "~/clickhouse/client";

import { VERSION } from "~/env";

export namespace Log {
   type LogKind = "INFO" | "WARNING" | "UNEXPECTED_ERROR";

   async function write(
      kind: LogKind,
      timestamp: string,
      message: string | undefined | null,
      traceId: string | undefined | null,
   ) {
      return ch.insert({
         table: "observability.logs",
         values: [
            {
               timestamp,
               service_name: "chat-backend",
               service_version: VERSION,
               kind,
               message: message ?? null,
               trace_id: traceId ?? null,
            },
         ],
         format: "JSONEachRow",
      });
   }

   export async function info(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.info(
         `${timestamp} [chat-backend@${VERSION}]${traceId ? ` (${traceId})` : ""} INFO: ${message}`,
      );

      return write("INFO", timestamp, message, traceId);
   }

   export async function warn(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.warn(
         styleText(
            "yellow",
            `${timestamp} [chat-backend@${VERSION}]${traceId ? ` (${traceId})` : ""} WARN: ${message}`,
         ),
      );

      return write("WARNING", timestamp, message, traceId);
   }

   export async function error(message?: string | null) {
      const traceId = trace.getSpan(context.active())?.spanContext().traceId;
      const timestamp = toCHDate(new Date());

      console.error(
         styleText(
            "red",
            `${timestamp} [chat-backend@${VERSION}]${traceId ? ` (${traceId})` : ""} ERROR: ${message}`,
         ),
      );

      return write("UNEXPECTED_ERROR", timestamp, message, traceId);
   }
}
