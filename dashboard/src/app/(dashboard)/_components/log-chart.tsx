import type {
   LogBucket,
   LogBucketSize,
   LogKind,
} from "@repo/clickhouse/observability";
import { getLogBuckets } from "../actions";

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
   size: LogBucketSize;
};

export async function LogChart(props: LogChartProps) {
   const buckets = await getLogBuckets(props.size, props.minKind);
   const maxTotal = Math.max(...buckets.map((bucket) => bucket.totalCount), 1);
   const total = buckets.reduce((sum, bucket) => sum + bucket.totalCount, 0);
   const labelEvery = props.size === "hour" ? 6 : 1;

   return (
      <section className="rounded-md border border-white/10 bg-sc/40 p-4">
         <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
               <h2 className="text-base font-semibold">Log volume</h2>
               <p className="text-sm text-fg/60">
                  {windowLabels[props.size]} · {severityLabels[props.minKind]}+
               </p>
            </div>

            <div className="flex items-center gap-3 text-xs text-fg/60">
               <LegendDot className="bg-sky-400" label="Info" />
               <LegendDot className="bg-amber-300" label="Warning" />
               <LegendDot className="bg-rose-400" label="Error" />
               <span className="text-fg/80">{total} total</span>
            </div>
         </div>

         <div
            className="grid h-48 grid-flow-col auto-cols-fr items-end gap-2"
            role="img"
            aria-label={`Log counts for ${windowLabels[props.size].toLowerCase()}`}
         >
            {buckets.map((bucket, index) => (
               <BucketBar
                  key={bucket.bucket}
                  bucket={bucket}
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
   maxTotal: number;
   showLabel: boolean;
}) {
   const total = props.bucket.totalCount;
   const height = total > 0 ? Math.max((total / props.maxTotal) * 100, 4) : 0;

   return (
      <div
         className="flex h-full min-w-0 flex-col justify-end gap-2"
         title={`${props.bucket.timeLabel}: ${total} logs`}
      >
         <div className="flex h-40 items-end rounded-sm bg-white/5">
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
