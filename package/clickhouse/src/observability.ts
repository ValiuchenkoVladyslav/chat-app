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
   start_unix_ns?: string | number;

   trace_id: string;
   span_id: string;
   parent_span_id: string | null;

   service_name: string;
   service_version: string;

   span_name: string;

   span_kind: SpanKind;

   status_code: TraceStatusCode;
   status_message: string | null;

   duration_ns: number | string;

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
   bucketMs: number;
   timeLabel: string;
   infoCount: number;
   warningsCount: number;
   errorsCount: number;
   totalCount: number;
};

type LogBucketQueryRow = {
   bucketMs: number | string;
   infoCount: number | string;
   warningsCount: number | string;
   errorsCount: number | string;
   totalCount: number | string;
};

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const LOG_BUCKET_CONFIG = {
   hour: {
      count: 24,
      intervalMs: HOUR_MS,
      bucketExpression: "toStartOfHour(timestamp)",
   },
   day: {
      count: 7,
      intervalMs: DAY_MS,
      bucketExpression: "toStartOfDay(timestamp)",
   },
   week: {
      count: 4,
      intervalMs: 7 * DAY_MS,
      bucketExpression: "toStartOfWeek(timestamp, 1)",
   },
} satisfies Record<
   LogBucketSize,
   {
      count: number;
      intervalMs: number;
      bucketExpression: string;
   }
>;

const MONTH_LABELS = [
   "Jan",
   "Feb",
   "Mar",
   "Apr",
   "May",
   "Jun",
   "Jul",
   "Aug",
   "Sep",
   "Oct",
   "Nov",
   "Dec",
] as const;

function startOfUtcBucket(date: Date, size: LogBucketSize) {
   const bucket = new Date(date);

   bucket.setUTCMinutes(0, 0, 0);

   if (size === "hour") {
      return bucket;
   }

   bucket.setUTCHours(0, 0, 0, 0);

   if (size === "day") {
      return bucket;
   }

   const day = bucket.getUTCDay();
   const mondayOffset = day === 0 ? 6 : day - 1;
   bucket.setUTCDate(bucket.getUTCDate() - mondayOffset);

   return bucket;
}

function getLogBucketWindow(
   size: LogBucketSize,
   anchor?: Date | null,
   now = new Date(),
) {
   const config = LOG_BUCKET_CONFIG[size];

   if (anchor && Number.isFinite(anchor.getTime())) {
      const start = startOfUtcBucket(anchor, size);

      return {
         ...config,
         start,
         end: new Date(start.getTime() + config.count * config.intervalMs),
      };
   }

   const currentBucket = startOfUtcBucket(now, size);
   const start = new Date(
      currentBucket.getTime() - (config.count - 1) * config.intervalMs,
   );

   return {
      ...config,
      start,
      end: now,
   };
}

function toCount(value: number | string | null | undefined) {
   return Number(value ?? 0);
}

function formatLogBucketLabel(date: Date, size: LogBucketSize) {
   if (size === "hour") {
      return `${date.getUTCHours().toString().padStart(2, "0")}:00`;
   }

   return `${MONTH_LABELS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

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
            timestamp: toCHDateTime64(span.startTime),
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
               timestamp: toCHDateTime64(event.time),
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
      bucketSize?: LogBucketSize,
      bucketStart?: Date | null,
   ) {
      const window = bucketSize
         ? getLogBucketWindow(bucketSize, bucketStart)
         : null;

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
               AND CAST(kind, 'Int8') >= {minKind:Int8}
               ${
                  window
                     ? "AND timestamp >= parseDateTime64BestEffort({start:String}, 3, 'UTC')"
                     : ""
               }
               ${
                  window
                     ? "AND timestamp < parseDateTime64BestEffort({end:String}, 3, 'UTC')"
                     : ""
               }
            ORDER BY timestamp DESC
            LIMIT {limit:UInt32}
         `,
         query_params: {
            service,
            minKind: LOG_KIND_PRIORITY[minKind],
            limit,
            ...(window
               ? { start: toCHDate(window.start), end: toCHDate(window.end) }
               : {}),
         },
         format: "JSONEachRow",
      });

      return result.json<LogRow>();
   }

   async getLogBuckets(
      service: string,
      size: LogBucketSize,
      minKind: LogKind = "WARNING",
      bucketStart?: Date | null,
   ) {
      const window = getLogBucketWindow(size, bucketStart);

      const result = await this.ch.query({
         query: `
            SELECT
               toUnixTimestamp(toDateTime(bucket, 'UTC')) * 1000 AS bucketMs,
               countIf(kind = 'INFO') AS infoCount,
               countIf(kind = 'WARNING') AS warningsCount,
               countIf(kind = 'UNEXPECTED_ERROR') AS errorsCount,
               count() AS totalCount
            FROM
            (
               SELECT
                  ${window.bucketExpression} AS bucket,
                  kind
               FROM observability.logs
               WHERE
                  service_name = {service:String}
                  AND timestamp >= parseDateTime64BestEffort({start:String}, 3, 'UTC')
                  AND timestamp < parseDateTime64BestEffort({end:String}, 3, 'UTC')
                  AND CAST(kind, 'Int8') >= {minKind:Int8}
            )
            GROUP BY bucket
            ORDER BY bucket ASC
         `,
         query_params: {
            service,
            start: toCHDate(window.start),
            end: toCHDate(window.end),
            minKind: LOG_KIND_PRIORITY[minKind],
         },
         format: "JSONEachRow",
      });

      const rows = await result.json<LogBucketQueryRow>();
      const rowsByBucket = new Map(
         rows.map((row) => [Number(row.bucketMs), row]),
      );

      return Array.from({ length: window.count }, (_, index) => {
         const date = new Date(
            window.start.getTime() + index * window.intervalMs,
         );
         const row = rowsByBucket.get(date.getTime());

         return {
            bucket: toCHDate(date),
            bucketMs: date.getTime(),
            timeLabel: formatLogBucketLabel(date, size),
            infoCount: toCount(row?.infoCount),
            warningsCount: toCount(row?.warningsCount),
            errorsCount: toCount(row?.errorsCount),
            totalCount: toCount(row?.totalCount),
         } satisfies LogBucket;
      });
   }

   async getTracesByTraceId(traceId: string) {
      const result = await this.ch.query({
         query: `
            SELECT
               timestamp,
               toString(toUnixTimestamp64Nano(timestamp)) AS start_unix_ns,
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

function toCHDateTime64(value: [number, number]) {
   const seconds = value[0];
   const nanoseconds = value[1];
   const datePart = new Date(seconds * 1000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
   const fractionalPart = nanoseconds.toString().padStart(9, "0");

   return `${datePart}.${fractionalPart}`;
}
