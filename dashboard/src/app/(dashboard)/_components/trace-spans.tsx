import type { TraceRow, TraceStatusCode } from "@repo/clickhouse/observability";
import { getTracesByTraceId } from "../actions";

const statusClasses = {
   UNSET: "border-white/10 bg-white/5 text-fg/60",
   OK: "border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
   ERROR: "border-rose-400/25 bg-rose-400/10 text-rose-100",
} satisfies Record<TraceStatusCode, string>;

type TraceSpansProps = {
   traceId: string;
};

export async function TraceSpans(props: TraceSpansProps) {
   const spans = await getTracesByTraceId(props.traceId);

   if (spans.length === 0) {
      return (
         <section className="rounded-md border border-white/10 p-6 text-sm text-fg/55">
            No traces found.
         </section>
      );
   }

   return (
      <section>
         <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Connected spans</h2>
            <span className="text-sm text-fg/55">{spans.length} shown</span>
         </div>

         <ol className="overflow-hidden rounded-md border border-white/10">
            {spans.map((span) => (
               <li
                  key={`${span.trace_id}-${span.span_id}`}
                  className="border-b border-white/10 p-3 last:border-b-0"
               >
                  <TraceSpanRow span={span} />
               </li>
            ))}
         </ol>
      </section>
   );
}

function TraceSpanRow(props: { span: TraceRow }) {
   const hasAttributes = Object.keys(props.span.attributes).length > 0;
   const hasEvents = props.span.events.length > 0;

   return (
      <div className="text-sm">
         <div className="grid grid-cols-1 gap-2 md:grid-cols-[9.5rem_minmax(0,1fr)_7rem_6rem] md:items-center md:gap-4">
            <time
               className="text-fg/55"
               dateTime={toIsoDate(props.span.timestamp)}
            >
               {formatTimestamp(props.span.timestamp)}
            </time>

            <div className="min-w-0">
               <p className="truncate font-medium text-fg">
                  {props.span.span_name}
               </p>
               <p className="truncate text-xs text-fg/45">
                  {props.span.service_name}@{props.span.service_version} ·{" "}
                  {props.span.span_kind}
               </p>
            </div>

            <span
               className={`w-fit rounded-md border px-2 py-1 text-xs font-medium ${statusClasses[props.span.status_code]}`}
            >
               {props.span.status_code}
            </span>

            <span className="text-fg/65 md:text-right">
               {formatDuration(props.span.duration_ns)}
            </span>
         </div>

         {(props.span.status_message || props.span.parent_span_id) && (
            <div className="mt-2 grid gap-1 text-xs text-fg/50 md:grid-cols-[9.5rem_minmax(0,1fr)] md:gap-4">
               <span />
               <p className="min-w-0 truncate">
                  {props.span.status_message ??
                     `Parent ${props.span.parent_span_id}`}
               </p>
            </div>
         )}

         {(hasAttributes || hasEvents) && (
            <details className="mt-3 text-xs text-fg/60">
               <summary className="w-fit cursor-pointer text-fg/75">
                  Details
               </summary>

               {hasAttributes && (
                  <dl className="mt-2 grid gap-1">
                     {Object.entries(props.span.attributes).map(
                        ([name, value]) => (
                           <div
                              key={name}
                              className="grid grid-cols-1 gap-1 md:grid-cols-[14rem_minmax(0,1fr)]"
                           >
                              <dt className="truncate text-fg/45">{name}</dt>
                              <dd className="min-w-0 truncate">{value}</dd>
                           </div>
                        ),
                     )}
                  </dl>
               )}

               {hasEvents && (
                  <ul className="mt-2 grid gap-1">
                     {props.span.events.map((event) => (
                        <li
                           key={`${event.timestamp}-${event.name}`}
                           className="truncate"
                        >
                           {formatTimestamp(event.timestamp)} · {event.name}
                        </li>
                     ))}
                  </ul>
               )}
            </details>
         )}
      </div>
   );
}

function toIsoDate(value: string) {
   if (value.includes("T")) {
      return value.endsWith("Z") ? value : `${value}Z`;
   }

   return `${value.replace(" ", "T")}Z`;
}

function formatTimestamp(value: string) {
   const date = new Date(toIsoDate(value));

   if (Number.isNaN(date.getTime())) {
      return value;
   }

   return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "UTC",
   }).format(date);
}

function formatDuration(value: number) {
   const ns = Number(value);

   if (!Number.isFinite(ns)) {
      return "0 ms";
   }

   if (ns >= 1_000_000_000) {
      return `${(ns / 1_000_000_000).toFixed(2)} s`;
   }

   if (ns >= 1_000_000) {
      return `${(ns / 1_000_000).toFixed(2)} ms`;
   }

   if (ns >= 1_000) {
      return `${(ns / 1_000).toFixed(2)} us`;
   }

   return `${Math.round(ns)} ns`;
}
