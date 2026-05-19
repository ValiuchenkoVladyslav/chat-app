import type { ClickHouseClient } from "@clickhouse/client";
import type { ReadableSpan } from "@opentelemetry/sdk-trace-base";
import { toCHDate } from "./util";

export type LogKind = "INFO" | "WARNING" | "UNEXPECTED_ERROR";

export type LogRow = {
   timestamp: string;

   service_name: string;
   service_version: string;

   kind: LogKind;

   message: string | null;

   trace_id: string | null;
};

export type SpanKind =
   | "INTERNAL"
   | "SERVER"
   | "CLIENT"
   | "PRODUCER"
   | "CONSUMER";

export type TraceStatusCode = "UNSET" | "OK" | "ERROR";

export type TraceEvent = {
   name: string;
   timestamp: string;
   attributes: Record<string, string>;
};

export type TraceRow = {
   timestamp: string;

   trace_id: string;
   span_id: string;
   parent_span_id: string | null;

   service_name: string;
   service_version: string;

   span_name: string;

   span_kind: SpanKind;

   status_code: TraceStatusCode;
   status_message: string | null;

   duration_ns: number;

   attributes: Record<string, string>;

   events: TraceEvent[];
};

const LOG_KIND_PRIORITY: Record<LogKind, number> = {
   INFO: 0,
   WARNING: 1,
   UNEXPECTED_ERROR: 2,
};

export type LogBucketSize = "hour" | "day" | "week";

export type LogBucket = {
   bucket: string;
   timeLabel: string;
   warningsCount: number;
   errorsCount: number;
};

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
            } satisfies LogRow,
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
            span_kind: span.kind as unknown as SpanKind,
            span_id: ctx.spanId,

            status_code: span.status.code as unknown as TraceStatusCode,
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
               attributes: {},
            })),
         } satisfies TraceRow;
      });

      return this.ch.insert({
         table: "observability.traces",
         values,
         format: "JSONEachRow",
      });
   }

   async getRecentLogs(
      service: string,
      minKind: LogKind = "INFO",
      limit = 100,
   ) {
      const result = await this.ch.query({
         query: `
            SELECT
               timestamp,
               service_name,
               service_version,
               kind,
               message,
               trace_id
            FROM observability.logs
            WHERE
               service_name = {service:String}
               AND kind >= {minKind:UInt8}
            ORDER BY timestamp DESC
            LIMIT {limit:UInt32}
         `,
         query_params: {
            service,
            minKind: LOG_KIND_PRIORITY[minKind],
            limit,
         },
         format: "JSONEachRow",
      });

      return result.json<LogRow>();
   }

   async getTracesByTraceId(traceId: string) {
      const result = await this.ch.query({
         query: `
            SELECT
               timestamp,
               trace_id,
               span_id,
               parent_span_id,
               service_name,
               service_version,
               span_name,
               span_kind,
               status_code,
               status_message,
               duration_ns,
               attributes,
               events
            FROM observability.traces
            WHERE trace_id = {traceId:FixedString(32)}
            ORDER BY timestamp ASC
         `,
         query_params: {
            traceId,
         },
         format: "JSONEachRow",
      });

      return result.json<TraceRow>();
   }
}
