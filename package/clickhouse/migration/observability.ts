import { createClient } from "@clickhouse/client";

const ch = createClient({
   url: process.env.CLICKHOUSE_URL,
   username: process.env.CLICKHOUSE_USER,
   password: process.env.CLICKHOUSE_PASSWORD,
});

await ch.command({ query: `CREATE DATABASE IF NOT EXISTS observability;` });

await ch.command({
   query: `
      CREATE TABLE IF NOT EXISTS observability.traces
         (
            timestamp DateTime64(9, 'UTC') DEFAULT now64(9, 'UTC'),

            trace_id FixedString(32),
            span_id FixedString(16),
            parent_span_id Nullable(FixedString(16)),

            service_name LowCardinality(String),
            service_version LowCardinality(String),

            span_name LowCardinality(String),

            span_kind Enum8(
               'INTERNAL' = 0,
               'SERVER' = 1,
               'CLIENT' = 2,
               'PRODUCER' = 3,
               'CONSUMER' = 4
            ),

            status_code Enum8(
               'UNSET' = 0,
               'OK' = 1,
               'ERROR' = 2
            ),
            status_message Nullable(String),

            duration_ns UInt64,

            attributes Map(LowCardinality(String), String),

            events Array(
               Tuple(
                  name String,
                  timestamp DateTime64(9, 'UTC'),
                  attributes Map(LowCardinality(String), String)
               )
            ),
         )
         ENGINE = MergeTree
         PARTITION BY toDate(timestamp)
         ORDER BY (
            trace_id,
            timestamp
         )
         TTL toDateTime(timestamp) + INTERVAL 30 DAY;
   `,
});

await ch.command({
   query: `
      ALTER TABLE observability.traces
      MODIFY COLUMN timestamp DateTime64(9, 'UTC') DEFAULT now64(9, 'UTC');
   `,
});

await ch.command({
   query: `
      CREATE TABLE IF NOT EXISTS observability.logs
         (
            timestamp DateTime64(3, 'UTC') DEFAULT now64(3, 'UTC'),

            service_name LowCardinality(String),
            service_version LowCardinality(String),

            kind Enum8(
               'INFO' = 0,
               'WARNING' = 1,
               'UNEXPECTED_ERROR' = 2
            ),

            message Nullable(String),

            trace_id Nullable(FixedString(32))
         )
         ENGINE = MergeTree
         PARTITION BY toDate(timestamp)
         ORDER BY (
            service_name,
            service_version,
            timestamp
         )
         TTL toDateTime(timestamp) + INTERVAL 30 DAY;
   `,
});
