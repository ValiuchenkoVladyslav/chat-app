"use server";

import type { LogBucketSize, LogKind } from "@repo/clickhouse/observability";
import { userAuth } from "~/auth";
import { observability } from "~/clickhouse";

export async function getRecentLogs(minKind?: LogKind, limit?: number) {
   await userAuth();

   return observability.getRecentLogs("chat-backend", minKind, limit);
}

export async function getLogsForWindow(
   minKind: LogKind,
   size: LogBucketSize,
   limit = 200,
   bucketStartMs?: number,
) {
   await userAuth();

   return observability.getRecentLogs(
      "chat-backend",
      minKind,
      limit,
      size,
      toDate(bucketStartMs),
   );
}

export async function getLogBuckets(
   size: LogBucketSize,
   minKind: LogKind,
   bucketStartMs?: number,
) {
   await userAuth();

   return observability.getLogBuckets(
      "chat-backend",
      size,
      minKind,
      toDate(bucketStartMs),
   );
}

export async function getTracesByTraceId(traceId: string) {
   await userAuth();

   return observability.getTracesByTraceId(traceId);
}

function toDate(value: number | undefined) {
   if (value === undefined || !Number.isFinite(value)) {
      return null;
   }

   return new Date(value);
}
