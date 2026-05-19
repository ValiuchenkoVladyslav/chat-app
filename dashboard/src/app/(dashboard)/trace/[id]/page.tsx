import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TraceSkeleton } from "../../_components/log-skeletons";
import { TraceSpans } from "../../_components/trace-spans";

type TracePageProps = {
   params: Promise<{
      id: string;
   }>;
};

export default async function TracePage(props: TracePageProps) {
   const params = await props.params;
   const traceId = params.id.trim().toLowerCase();

   if (!/^[a-f0-9]{32}$/.test(traceId)) {
      notFound();
   }

   return (
      <div className="flex w-full flex-col">
         <Suspense fallback={<TraceSkeleton />}>
            <TraceSpans traceId={traceId} />
         </Suspense>
      </div>
   );
}
