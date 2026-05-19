"use server";

import type { LogBucketSize, LogKind } from "@repo/clickhouse/observability";
import { userAuth } from "~/auth";
import { observability } from "~/clickhouse";

export async function getRecentLogs(minKind?: LogKind, limit?: number) {
   await userAuth();

   return observability.getRecentLogs("chat-backend", minKind, limit);
}

export async function getLogBuckets(size: LogBucketSize, offset?: Date) {
   await userAuth();

   return [];
}

export async function getTracesByTraceId(traceId: string) {
   await userAuth();

   return observability.getTracesByTraceId(traceId);
}
