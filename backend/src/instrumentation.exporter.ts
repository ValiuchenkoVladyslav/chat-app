import { type ExportResult, ExportResultCode } from "@opentelemetry/core";
import type { ReadableSpan, SpanExporter } from "@opentelemetry/sdk-trace-base";
import { ch, toCHDate } from "~/clickhouse/client";

export class ClickhouseExporter implements SpanExporter {
   async export(
      spans: ReadableSpan[],
      resultCallback: (result: ExportResult) => void,
   ): Promise<void> {
      try {
         if (spans.length === 0) {
            resultCallback({
               code: ExportResultCode.SUCCESS,
            });

            return;
         }

         const values = spans.map((span) => {
            const ctx = span.spanContext();
            return {
               timestamp: toCHDate(
                  new Date(
                     Math.floor(
                        span.startTime[0] * 1e3 + span.startTime[1] / 1e6,
                     ),
                  ),
               ),

               trace_id: ctx.traceId,
               span_id: ctx.spanId,
               parent_span_id: span.parentSpanContext?.spanId ?? null,

               service_name:
                  span.resource.attributes["service.name"] ?? "unknown",

               service_version:
                  span.resource.attributes["service.version"] ?? "unknown",

               span_name: span.name,

               span_kind: span.kind,

               status_code: span.status.code,
               status_message: span.status.message ?? null,

               duration_ns:
                  (span.endTime[0] - span.startTime[0]) * 1_000_000_000 +
                  (span.endTime[1] - span.startTime[1]),

               attributes: Object.fromEntries(
                  Object.entries(span.attributes).map(([k, v]) => [
                     k,
                     String(v),
                  ]),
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

         await ch.insert({
            table: "observability.traces",
            values,
            format: "JSONEachRow",
         });

         resultCallback({
            code: ExportResultCode.SUCCESS,
         });
      } catch (error) {
         console.error("clickhouse exporter failed", error);

         resultCallback({
            code: ExportResultCode.FAILED,
         });
      }
   }

   async shutdown() {}

   async forceFlush() {}
}
