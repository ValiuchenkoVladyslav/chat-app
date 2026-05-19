import type { LogBucketSize, LogKind } from "@repo/clickhouse/observability";
import { Suspense } from "react";
import { LogChart } from "./_components/log-chart";
import {
   LogFilterControls,
   type LogSeverityValue,
   type LogTimeValue,
} from "./_components/log-filter-controls";
import { LogList } from "./_components/log-list";
import { LogChartSkeleton, LogListSkeleton } from "./_components/log-skeletons";

type SearchParams = Record<string, string | string[] | undefined>;

type LogsPageProps = {
   searchParams?: Promise<SearchParams> | SearchParams;
};

const severityToKind = {
   info: "INFO",
   warning: "WARNING",
   error: "UNEXPECTED_ERROR",
} satisfies Record<LogSeverityValue, LogKind>;

const timeToBucketSize = {
   hours: "hour",
   days: "day",
   weeks: "week",
} satisfies Record<LogTimeValue, LogBucketSize>;

export default async function LogsPage(props: LogsPageProps) {
   const searchParams = await props.searchParams;
   const severity = parseSeverity(searchParams?.severity);
   const time = parseTime(searchParams?.time);
   const minKind = severityToKind[severity];
   const bucketSize = timeToBucketSize[time];
   const streamKey = `${severity}-${time}`;

   return (
      <div className="flex w-full flex-col">
         <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1>Logs</h1>
            <LogFilterControls severity={severity} time={time} />
         </div>

         <Suspense key={`chart-${streamKey}`} fallback={<LogChartSkeleton />}>
            <LogChart minKind={minKind} size={bucketSize} />
         </Suspense>

         <Suspense key={`list-${streamKey}`} fallback={<LogListSkeleton />}>
            <LogList minKind={minKind} size={bucketSize} />
         </Suspense>
      </div>
   );
}

function parseSeverity(value: string | string[] | undefined): LogSeverityValue {
   const param = Array.isArray(value) ? value[0] : value;

   if (param === "info" || param === "error") {
      return param;
   }

   return "warning";
}

function parseTime(value: string | string[] | undefined): LogTimeValue {
   const param = Array.isArray(value) ? value[0] : value;

   if (param === "days" || param === "weeks") {
      return param;
   }

   return "hours";
}
