import type { ClickHouseClient } from "@clickhouse/client";
import type { ReadableSpan } from "@opentelemetry/sdk-trace-base";
import { toCHDate } from "./util";

export type LogKind = "INFO" | "WARNING" | "UNEXPECTED_ERROR";

export class Observability {
   constructor(
      private ch: ClickHouseClient,
      public serviceName: string,
      public serviceVersion: string,
   ) {}

   async writeLog(
      kind: LogKind,
      timestamp: string,
      message?: string | null,
      traceId?: string | null,
   ) {
      return this.ch.insert({
         table: "observability.logs",
         values: [
            {
               timestamp,
               service_name: this.serviceName,
               service_version: this.serviceVersion,
               kind,
               message: message ?? null,
               trace_id: traceId ?? null,
            },
         ],
         format: "JSONEachRow",
      });
   }

   async writeTraces(spans: ReadableSpan[]) {
      const values = spans.map((span) => {
         const ctx = span.spanContext();

         return {
            timestamp: toCHDate(
               new Date(
                  Math.floor(span.startTime[0] * 1e3 + span.startTime[1] / 1e6),
               ),
            ),

            trace_id: ctx.traceId,
            parent_span_id: span.parentSpanContext?.spanId ?? null,

            service_name: this.serviceName,
            service_version: this.serviceVersion,

            span_name: span.name,
            span_kind: span.kind,
            span_id: ctx.spanId,

            status_code: span.status.code,
            status_message: span.status.message ?? null,

            duration_ns:
               (span.endTime[0] - span.startTime[0]) * 1e9 +
               (span.endTime[1] - span.startTime[1]),

            attributes: Object.fromEntries(
               Object.entries(span.attributes).map(([k, v]) => [k, String(v)]),
            ),

            events: span.events.map((event) => ({
               name: event.name,
               timestamp: toCHDate(
                  new Date(
                     Math.floor(event.time[0] * 1e3 + event.time[1] / 1e6),
                  ),
               ),
            })),
         };
      });

      return this.ch.insert({
         table: "observability.traces",
         values,
         format: "JSONEachRow",
      });
   }
}
