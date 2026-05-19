import type {
   LogBucketSize,
   LogKind,
   LogRow,
} from "@repo/clickhouse/observability";
import Link from "next/link";
import { getLogsForWindow } from "../actions";

const severityLabels = {
   INFO: "Info",
   WARNING: "Warning",
   UNEXPECTED_ERROR: "Error",
} satisfies Record<LogKind, string>;

const severityClasses = {
   INFO: "border-sky-400/25 bg-sky-400/10 text-sky-200",
   WARNING: "border-amber-300/25 bg-amber-300/10 text-amber-100",
   UNEXPECTED_ERROR: "border-rose-400/25 bg-rose-400/10 text-rose-100",
} satisfies Record<LogKind, string>;

type LogListProps = {
   minKind: LogKind;
   size: LogBucketSize;
   bucketStartMs?: number | undefined;
};

export async function LogList(props: LogListProps) {
   const logs = await getLogsForWindow(
      props.minKind,
      props.size,
      200,
      props.bucketStartMs,
   );

   return (
      <section className="min-h-screen pt-4">
         <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Logs</h2>
            <span className="text-sm text-fg/55">{logs.length} shown</span>
         </div>

         <ul className="overflow-hidden rounded-md border border-white/10">
            {logs.length === 0 ? (
               <li className="p-6 text-sm text-fg/55">No logs found.</li>
            ) : (
               logs.map((log) => (
                  <li
                     key={`${log.timestamp}-${log.kind}-${log.trace_id ?? log.message ?? "none"}-${log.service_version}`}
                     className="border-b border-white/10 last:border-b-0"
                  >
                     <LogRowItem log={log} />
                  </li>
               ))
            )}
         </ul>
      </section>
   );
}

function LogRowItem(props: { log: LogRow }) {
   const content = <LogRowContent log={props.log} />;

   if (props.log.trace_id) {
      return (
         <Link
            href={`/trace/${props.log.trace_id}`}
            className="block duration-200 hover:bg-white/5 focus:bg-white/5 focus:outline-none"
         >
            {content}
         </Link>
      );
   }

   return <div className="opacity-70">{content}</div>;
}

function LogRowContent(props: { log: LogRow }) {
   return (
      <div className="grid grid-cols-1 gap-2 p-3 text-sm md:grid-cols-[9.5rem_6.5rem_minmax(0,1fr)_7rem] md:items-center md:gap-4">
         <time className="text-fg/55" dateTime={toIsoDate(props.log.timestamp)}>
            {formatTimestamp(props.log.timestamp)}
         </time>

         <span
            className={`w-fit rounded-md border px-2 py-1 text-xs font-medium ${severityClasses[props.log.kind]}`}
         >
            {severityLabels[props.log.kind]}
         </span>

         <div className="min-w-0">
            <p className="truncate text-fg">
               {props.log.message ?? "No message"}
            </p>
            <p className="truncate text-xs text-fg/45">
               {props.log.service_name}@{props.log.service_version}
            </p>
         </div>

         {props.log.trace_id ? (
            <span className="w-fit rounded-md border border-white/15 px-2 py-1 text-xs text-fg/80 md:justify-self-end">
               Trace
            </span>
         ) : (
            <span className="w-fit rounded-md border border-white/10 px-2 py-1 text-xs text-fg/45 md:justify-self-end">
               No trace
            </span>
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
      hour12: false,
      timeZone: "UTC",
   }).format(date);
}
