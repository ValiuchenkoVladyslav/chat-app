"use client";

import type { TraceRow, TraceStatusCode } from "@repo/clickhouse/observability";
import { useMemo, useState } from "react";

const statusClasses = {
   UNSET: "border-blue-400/25 bg-blue-400/10 text-blue-100",
   OK: "border-blue-400/25 bg-blue-400/10 text-blue-100",
   ERROR: "border-rose-400/25 bg-rose-400/10 text-rose-100",
} satisfies Record<TraceStatusCode, string>;

const axisTicks = [0, 0.25, 0.5, 0.75, 1] as const;

type TraceTimelineProps = {
   traceId: string;
   spans: TraceRow[];
};

type TraceSpanNode = {
   span: TraceRow;
   children: TraceSpanNode[];
   startNs: bigint;
   durationNs: bigint;
   endNs: bigint;
   startOffsetMs: number;
   durationMs: number;
};

type TraceTimelineRow = TraceSpanNode & {
   depth: number;
};

type TraceTimelineData = {
   rows: TraceTimelineRow[];
   durationMs: number;
   scaleDurationMs: number;
};

export function TraceTimeline(props: TraceTimelineProps) {
   const timeline = useMemo(
      () => buildTraceTimeline(props.spans),
      [props.spans],
   );
   const [selectedSpanId, setSelectedSpanId] = useState(
      timeline.rows[0]?.span.span_id,
   );
   const selectedRow =
      timeline.rows.find((row) => row.span.span_id === selectedSpanId) ??
      timeline.rows[0];
   const serviceCount = new Set(props.spans.map((span) => span.service_name))
      .size;

   return (
      <>
         <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-white/10 bg-bg/35 px-4 py-3 text-sm">
            <TraceMetric
               label="Trace ID"
               value={props.traceId}
               valueClassName="break-all font-mono"
            />
            <TraceMetric label="Spans" value={String(props.spans.length)} />
            <TraceMetric
               label="Duration"
               value={formatDurationMs(timeline.durationMs)}
            />
            <TraceMetric label="Services" value={String(serviceCount)} />
         </div>

         <div className="mt-5 min-w-0">
            <div className="grid grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] gap-3 pb-2 text-xs text-fg/45">
               <span />
               <div className="relative h-6 min-w-0">
                  {axisTicks.map((tick) => (
                     <TimelineTick
                        key={tick}
                        tick={tick}
                        durationMs={timeline.durationMs}
                     />
                  ))}
               </div>
            </div>

            <ol className="grid gap-2">
               {timeline.rows.map((row) => (
                  <TraceTimelineRowItem
                     key={row.span.span_id}
                     row={row}
                     scaleDurationMs={timeline.scaleDurationMs}
                     selected={row.span.span_id === selectedRow?.span.span_id}
                     onSelect={() => setSelectedSpanId(row.span.span_id)}
                  />
               ))}
            </ol>
         </div>

         {selectedRow && <TraceSpanDetails span={selectedRow.span} />}
      </>
   );
}

function TraceMetric(props: {
   label: string;
   value: string;
   valueClassName?: string | undefined;
}) {
   return (
      <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-fg/55">
         {props.label}:
         <strong
            className={`min-w-0 font-semibold text-fg ${props.valueClassName ?? ""}`}
         >
            {props.value}
         </strong>
      </span>
   );
}

function TimelineTick(props: { tick: number; durationMs: number }) {
   const alignment =
      props.tick === 0
         ? "translate-x-0 text-left"
         : props.tick === 1
           ? "-translate-x-full text-right"
           : "-translate-x-1/2 text-center";

   return (
      <span
         className={`absolute top-0 max-w-[4rem] truncate ${alignment}`}
         style={{ left: `${props.tick * 100}%` }}
      >
         {formatOffsetMs(props.durationMs * props.tick)}
      </span>
   );
}

function TraceTimelineRowItem(props: {
   row: TraceTimelineRow;
   scaleDurationMs: number;
   selected: boolean;
   onSelect: () => void;
}) {
   const left = clamp(
      (props.row.startOffsetMs / props.scaleDurationMs) * 100,
      0,
      100,
   );
   const width = clamp(
      (props.row.durationMs / props.scaleDurationMs) * 100,
      0,
      100 - left,
   );
   const durationLabel = formatDuration(props.row.span.duration_ns);

   return (
      <li>
         <button
            type="button"
            onClick={props.onSelect}
            aria-pressed={props.selected}
            className={`grid min-h-8 w-full grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] items-center gap-3 rounded-sm text-left duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
               props.selected ? "bg-white/8" : "hover:bg-white/5"
            }`}
         >
            <span
               className="relative min-w-0 py-1 text-sm"
               style={{
                  paddingLeft: `${Math.min(props.row.depth, 5) * 1.1}rem`,
               }}
            >
               <HierarchyMarkers depth={Math.min(props.row.depth, 5)} />
               <span className="block truncate">
                  <span
                     className={`font-semibold ${getTextClass(
                        props.row.span.status_code,
                     )}`}
                  >
                     {props.row.span.service_name}
                  </span>
                  <span className="text-fg/55">: </span>
                  <span className="text-fg/80">{props.row.span.span_name}</span>
               </span>
            </span>

            <span className="relative h-7 min-w-0 overflow-hidden rounded-sm bg-white/[0.03]">
               <span
                  className={`absolute inset-y-1 flex min-w-3 items-center overflow-hidden rounded-sm px-1 text-xs font-semibold text-white ${getBarClass(
                     props.row.span.status_code,
                  )}`}
                  style={{
                     left: `${left}%`,
                     width: `${width}%`,
                  }}
                  title={`${props.row.span.span_name}: ${durationLabel}`}
               >
                  <span className="truncate">{durationLabel}</span>
               </span>
            </span>
         </button>
      </li>
   );
}

function TraceSpanDetails(props: { span: TraceRow }) {
   const hasAttributes = Object.keys(props.span.attributes).length > 0;
   const hasEvents = props.span.events.length > 0;

   return (
      <div className="mt-5 rounded-md border border-white/10 bg-white/[0.03] p-4 text-sm">
         <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
               <h2 className="truncate text-base font-semibold text-fg">
                  {props.span.service_name}: {props.span.span_name}
               </h2>
               <p className="truncate text-xs text-fg/45">
                  {props.span.service_name}@{props.span.service_version}
               </p>
            </div>

            <span
               className={`rounded-md border px-2 py-1 text-xs font-medium ${statusClasses[props.span.status_code]}`}
            >
               {props.span.status_code}
            </span>
         </div>

         <dl className="mt-4 grid gap-2 text-xs md:grid-cols-[10rem_minmax(0,1fr)]">
            <TraceDetail
               label="Duration"
               value={formatDuration(props.span.duration_ns)}
            />
            <TraceDetail
               label="Started"
               value={formatTimestamp(props.span.timestamp)}
            />
            <TraceDetail label="Span kind" value={props.span.span_kind} />
            <TraceDetail label="Span ID" value={props.span.span_id} mono />
            {props.span.parent_span_id && (
               <TraceDetail
                  label="Parent span"
                  value={props.span.parent_span_id}
                  mono
               />
            )}
            {props.span.status_message && (
               <TraceDetail
                  label="Status message"
                  value={props.span.status_message}
               />
            )}
         </dl>

         {hasAttributes && (
            <div className="mt-4">
               <h3 className="text-xs font-semibold text-fg/70">Attributes</h3>
               <dl className="mt-2 grid gap-1 text-xs md:grid-cols-[14rem_minmax(0,1fr)]">
                  {Object.entries(props.span.attributes).map(
                     ([name, value]) => (
                        <TraceDetail key={name} label={name} value={value} />
                     ),
                  )}
               </dl>
            </div>
         )}

         {hasEvents && (
            <div className="mt-4">
               <h3 className="text-xs font-semibold text-fg/70">Events</h3>
               <ul className="mt-2 grid gap-1 text-xs text-fg/70">
                  {props.span.events.map((event) => (
                     <li
                        key={`${event.timestamp}-${event.name}`}
                        className="min-w-0 break-all"
                     >
                        {formatTimestamp(event.timestamp)} · {event.name}
                     </li>
                  ))}
               </ul>
            </div>
         )}
      </div>
   );
}

function TraceDetail(props: {
   label: string;
   value: string;
   mono?: boolean | undefined;
}) {
   return (
      <>
         <dt className="min-w-0 truncate text-fg/45">{props.label}</dt>
         <dd
            className={`min-w-0 break-all text-fg/75 ${
               props.mono ? "font-mono" : ""
            }`}
         >
            {props.value}
         </dd>
      </>
   );
}

function HierarchyMarkers(props: { depth: number }) {
   if (props.depth === 0) {
      return null;
   }

   return (
      <>
         {getHierarchyMarkerOffsets(props.depth).map((offset) => (
            <span
               key={offset}
               className="absolute inset-y-0 w-px bg-white/10"
               style={{ left: `${offset}rem` }}
            />
         ))}
         <span
            className="absolute top-1/2 h-px w-3 bg-white/20"
            style={{ left: `${(props.depth - 1) * 1.1 + 0.45}rem` }}
         />
      </>
   );
}

function getHierarchyMarkerOffsets(depth: number) {
   return Array.from({ length: depth }, (_, index) => index * 1.1 + 0.45);
}

function buildTraceTimeline(spans: TraceRow[]): TraceTimelineData {
   const nodes: TraceSpanNode[] = spans.map((span) => {
      const startNs = toStartNs(span);
      const durationNs = toDurationNs(span.duration_ns);

      return {
         span,
         children: [],
         startNs,
         durationNs,
         endNs: startNs + durationNs,
         startOffsetMs: 0,
         durationMs: toMilliseconds(durationNs),
      };
   });
   const traceStartNs = minBigInt(nodes.map((node) => node.startNs));
   const traceEndNs = maxBigInt(nodes.map((node) => node.endNs));

   for (const node of nodes) {
      node.startOffsetMs = toMilliseconds(node.startNs - traceStartNs);
   }

   nodes.sort(compareNodes);

   const nodesBySpanId = new Map(
      nodes.map((node) => [node.span.span_id, node]),
   );
   const roots: TraceSpanNode[] = [];

   for (const node of nodes) {
      const parent = node.span.parent_span_id
         ? nodesBySpanId.get(node.span.parent_span_id)
         : undefined;

      if (parent && parent !== node) {
         parent.children.push(node);
      } else {
         roots.push(node);
      }
   }

   for (const node of nodes) {
      node.children.sort(compareNodes);
   }

   roots.sort(compareNodes);

   const rows: TraceTimelineRow[] = [];
   const visited = new Set<string>();
   flattenNodes(roots.length > 0 ? roots : nodes, 0, visited, rows);

   const durationMs = Math.max(toMilliseconds(traceEndNs - traceStartNs), 0);

   return {
      rows,
      durationMs,
      scaleDurationMs: Math.max(durationMs, 1),
   };
}

function flattenNodes(
   nodes: TraceSpanNode[],
   depth: number,
   visited: Set<string>,
   rows: TraceTimelineRow[],
) {
   for (const node of nodes) {
      if (visited.has(node.span.span_id)) {
         continue;
      }

      visited.add(node.span.span_id);
      rows.push({ ...node, depth });
      flattenNodes(node.children, depth + 1, visited, rows);
   }
}

function compareNodes(left: TraceSpanNode, right: TraceSpanNode) {
   return (
      compareBigInt(left.startNs, right.startNs) ||
      compareBigInt(right.durationNs, left.durationNs) ||
      left.span.span_id.localeCompare(right.span.span_id)
   );
}

function getBarClass(status: TraceStatusCode) {
   if (status === "ERROR") {
      return "bg-rose-400";
   }

   return "bg-blue-500";
}

function getTextClass(status: TraceStatusCode) {
   if (status === "ERROR") {
      return "text-rose-300";
   }

   return "text-blue-300";
}

function toStartNs(span: TraceRow) {
   if (span.start_unix_ns !== undefined) {
      try {
         return BigInt(span.start_unix_ns);
      } catch {
         return toTimestampNs(span.timestamp);
      }
   }

   return toTimestampNs(span.timestamp);
}

function toTimestampNs(value: string) {
   const date = new Date(toIsoDate(value));

   if (Number.isNaN(date.getTime())) {
      return BigInt(0);
   }

   return BigInt(Math.round(date.getTime() * 1_000_000));
}

function toDurationNs(value: number | string) {
   const ns = Number(value);

   if (!Number.isFinite(ns)) {
      return BigInt(0);
   }

   return BigInt(Math.max(Math.round(ns), 0));
}

function toMilliseconds(value: bigint) {
   return Number(value) / 1_000_000;
}

function minBigInt(values: bigint[]) {
   return values.reduce((min, value) => (value < min ? value : min));
}

function maxBigInt(values: bigint[]) {
   return values.reduce((max, value) => (value > max ? value : max));
}

function compareBigInt(left: bigint, right: bigint) {
   if (left < right) {
      return -1;
   }

   if (left > right) {
      return 1;
   }

   return 0;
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

function formatDuration(value: number | string) {
   const ns = Number(value);

   if (!Number.isFinite(ns)) {
      return "0ms";
   }

   if (ns >= 1_000_000_000) {
      return `${(ns / 1_000_000_000).toFixed(1)}s`;
   }

   if (ns >= 1_000_000) {
      return `${(ns / 1_000_000).toFixed(1)}ms`;
   }

   if (ns >= 1_000) {
      return `${(ns / 1_000).toFixed(1)}us`;
   }

   return `${Math.round(ns)}ns`;
}

function formatDurationMs(value: number) {
   if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}s`;
   }

   return `${value.toFixed(1)}ms`;
}

function formatOffsetMs(value: number) {
   if (value === 0) {
      return "0ms";
   }

   if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}s`;
   }

   if (value >= 1) {
      return `${formatDecimal(value)}ms`;
   }

   return `${formatDecimal(value * 1000)}us`;
}

function formatDecimal(value: number) {
   return value.toFixed(1).replace(/\.0$/, "");
}

function clamp(value: number, min: number, max: number) {
   return Math.min(Math.max(value, min), max);
}
