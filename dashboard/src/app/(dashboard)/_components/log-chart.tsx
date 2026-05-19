import type {
   LogBucket,
   LogBucketSize,
   LogKind,
} from "@repo/clickhouse/observability";
import Link from "next/link";
import { getLogBuckets } from "../actions";
import type { LogSeverityValue, LogTimeValue } from "./log-filter-controls";

const windowLabels = {
   hour: "Last 24 hours",
   day: "Last 7 days",
   week: "Last 4 weeks",
} satisfies Record<LogBucketSize, string>;

const severityLabels = {
   INFO: "Info",
   WARNING: "Warning",
   UNEXPECTED_ERROR: "Error",
} satisfies Record<LogKind, string>;

type LogChartProps = {
   minKind: LogKind;
   severity: LogSeverityValue;
   size: LogBucketSize;
   bucketStartMs?: number | undefined;
};

export async function LogChart(props: LogChartProps) {
   const buckets = await getLogBuckets(
      props.size,
      props.minKind,
      props.bucketStartMs,
   );
   const maxTotal = Math.max(...buckets.map((bucket) => bucket.totalCount), 1);
   const total = buckets.reduce((sum, bucket) => sum + bucket.totalCount, 0);
   const labelEvery = props.size === "hour" ? 6 : 1;
   const windowLabel = getWindowLabel(props.size, props.bucketStartMs);
   const parentHref = getParentHref(props);

   return (
      <section className="rounded-md border border-white/10 bg-sc/40 p-4">
         <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
               <h2 className="text-base font-semibold">Log volume</h2>
               <p className="text-sm text-fg/60">
                  {windowLabel} · {severityLabels[props.minKind]}+
               </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-fg/60">
               {parentHref && (
                  <Link
                     href={parentHref}
                     scroll={false}
                     className="rounded-md border border-white/10 px-2 py-1 text-fg/75 duration-200 hover:border-white/20 hover:bg-white/5 focus-visible:border-white/30 focus-visible:outline-none"
                  >
                     {props.size === "hour" ? "Days" : "Weeks"}
                  </Link>
               )}
               <LegendDot className="bg-sky-400" label="Info" />
               <LegendDot className="bg-amber-300" label="Warning" />
               <LegendDot className="bg-rose-400" label="Error" />
               <span className="text-fg/80">{total} total</span>
            </div>
         </div>

         <div className="grid h-48 grid-flow-col auto-cols-fr items-end gap-2">
            {buckets.map((bucket, index) => (
               <BucketBar
                  key={bucket.bucket}
                  bucket={bucket}
                  href={getDrilldownHref(props.severity, props.size, bucket)}
                  maxTotal={maxTotal}
                  showLabel={index % labelEvery === 0}
               />
            ))}
         </div>
      </section>
   );
}

function BucketBar(props: {
   bucket: LogBucket;
   href?: string | undefined;
   maxTotal: number;
   showLabel: boolean;
}) {
   const total = props.bucket.totalCount;
   const height = total > 0 ? Math.max((total / props.maxTotal) * 100, 4) : 0;
   const className =
      "flex h-full min-w-0 flex-col justify-end gap-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white/30";
   const content = (
      <>
         <div className="flex h-40 items-end rounded-sm bg-white/5 duration-200 group-hover:bg-white/10">
            <div
               className="flex w-full flex-col-reverse overflow-hidden rounded-sm"
               style={{ height: `${height}%` }}
            >
               <BucketSegment
                  count={props.bucket.infoCount}
                  total={total}
                  className="bg-sky-400"
               />
               <BucketSegment
                  count={props.bucket.warningsCount}
                  total={total}
                  className="bg-amber-300"
               />
               <BucketSegment
                  count={props.bucket.errorsCount}
                  total={total}
                  className="bg-rose-400"
               />
            </div>
         </div>

         <span className="h-4 truncate text-center text-[11px] text-fg/45">
            {props.showLabel ? props.bucket.timeLabel : ""}
         </span>
      </>
   );

   if (props.href) {
      return (
         <Link
            href={props.href}
            scroll={false}
            className={`${className} group`}
            title={`${props.bucket.timeLabel}: ${total} logs`}
            aria-label={`Open ${props.bucket.timeLabel}, ${total} logs`}
         >
            {content}
         </Link>
      );
   }

   return (
      <div
         className={className}
         title={`${props.bucket.timeLabel}: ${total} logs`}
      >
         {content}
      </div>
   );
}

function BucketSegment(props: {
   count: number;
   total: number;
   className: string;
}) {
   if (props.count <= 0 || props.total <= 0) {
      return null;
   }

   return (
      <div
         className={props.className}
         style={{ height: `${(props.count / props.total) * 100}%` }}
      />
   );
}

function LegendDot(props: { className: string; label: string }) {
   return (
      <span className="inline-flex items-center gap-1.5">
         <span className={`h-2 w-2 rounded-full ${props.className}`} />
         {props.label}
      </span>
   );
}

function getDrilldownHref(
   severity: LogSeverityValue,
   size: LogBucketSize,
   bucket: LogBucket,
) {
   if (size === "hour") {
      return undefined;
   }

   return buildHref({
      severity,
      time: size === "week" ? "days" : "hours",
      from: bucket.bucketMs,
   });
}

function getParentHref(props: LogChartProps) {
   if (props.bucketStartMs === undefined) {
      return undefined;
   }

   if (props.size === "day") {
      return buildHref({
         severity: props.severity,
         time: "weeks",
      });
   }

   if (props.size === "hour") {
      return buildHref({
         severity: props.severity,
         time: "days",
         from: startOfUtcWeek(props.bucketStartMs),
      });
   }

   return undefined;
}

function buildHref(props: {
   severity: LogSeverityValue;
   time: LogTimeValue;
   from?: number;
}) {
   const params = new URLSearchParams();

   if (props.severity !== "warning") {
      params.set("severity", props.severity);
   }

   if (props.time !== "hours") {
      params.set("time", props.time);
   }

   if (props.from !== undefined) {
      params.set("from", String(props.from));
   }

   const query = params.toString();

   return query ? `/?${query}` : "/";
}

function getWindowLabel(
   size: LogBucketSize,
   bucketStartMs: number | undefined,
) {
   if (bucketStartMs === undefined) {
      return windowLabels[size];
   }

   const date = new Date(bucketStartMs);

   if (!Number.isFinite(date.getTime())) {
      return windowLabels[size];
   }

   if (size === "hour") {
      return formatDateLabel(date);
   }

   if (size === "day") {
      return `Week of ${formatDateLabel(date)}`;
   }

   return windowLabels[size];
}

function formatDateLabel(date: Date) {
   return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
   }).format(date);
}

function startOfUtcWeek(value: number) {
   const date = new Date(value);
   date.setUTCHours(0, 0, 0, 0);

   const day = date.getUTCDay();
   const mondayOffset = day === 0 ? 6 : day - 1;
   date.setUTCDate(date.getUTCDate() - mondayOffset);

   return date.getTime();
}
