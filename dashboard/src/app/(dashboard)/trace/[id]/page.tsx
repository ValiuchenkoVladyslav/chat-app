import Link from "next/link";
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
         <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
               <h1>Trace</h1>
               <p className="truncate text-sm text-fg/55">{traceId}</p>
            </div>

            <Link
               href="/"
               className="rounded-md border border-white/10 px-3 py-2 text-sm text-fg/80 duration-200 hover:border-white/20 hover:bg-white/5"
            >
               Logs
            </Link>
         </div>

         <Suspense fallback={<TraceSkeleton />}>
            <TraceSpans traceId={traceId} />
         </Suspense>
      </div>
   );
}
