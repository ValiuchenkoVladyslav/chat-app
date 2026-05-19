import { getTracesByTraceId } from "../actions";
import { TraceTimeline } from "./trace-timeline";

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

   return <TraceTimeline traceId={props.traceId} spans={spans} />;
}
