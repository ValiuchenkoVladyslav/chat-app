const chartSkeletonBars = Array.from(
   { length: 24 },
   (_, index) => `chart-bar-${index}`,
);

const logSkeletonRows = Array.from(
   { length: 10 },
   (_, index) => `log-row-${index}`,
);

const traceSkeletonRows = Array.from(
   { length: 6 },
   (_, index) => `trace-row-${index}`,
);

const traceMetricSkeletons = Array.from(
   { length: 5 },
   (_, index) => `trace-metric-${index}`,
);

export function LogChartSkeleton() {
   return (
      <div className="h-64 rounded-md border border-white/10 bg-sc/40 p-4">
         <div className="flex h-full items-end gap-2" aria-hidden="true">
            {chartSkeletonBars.map((key, index) => (
               <div
                  key={key}
                  className="flex min-w-0 flex-1 items-end rounded-sm bg-white/5"
               >
                  <div
                     className="w-full rounded-sm bg-white/10"
                     style={{ height: `${18 + (index % 7) * 9}%` }}
                  />
               </div>
            ))}
         </div>
      </div>
   );
}

export function LogListSkeleton() {
   return (
      <div className="min-h-screen rounded-md border border-white/10">
         {logSkeletonRows.map((key) => (
            <div
               key={key}
               className="grid grid-cols-[8rem_6rem_minmax(0,1fr)_6rem] gap-4 border-b border-white/10 p-3"
               aria-hidden="true"
            >
               <div className="h-4 rounded-sm bg-white/10" />
               <div className="h-4 rounded-sm bg-white/10" />
               <div className="h-4 rounded-sm bg-white/10" />
               <div className="h-4 rounded-sm bg-white/10" />
            </div>
         ))}
      </div>
   );
}

export function TraceSkeleton() {
   return (
      <div className="rounded-md border border-white/10 bg-sc/40 p-4">
         <div className="mb-5 flex flex-wrap gap-4 rounded-md border border-white/10 bg-bg/35 px-4 py-3">
            {traceMetricSkeletons.map((key) => (
               <div
                  key={key}
                  className="h-4 w-28 rounded-sm bg-white/10"
                  aria-hidden="true"
               />
            ))}
         </div>

         <div className="grid gap-2" aria-hidden="true">
            {traceSkeletonRows.map((key, index) => (
               <div
                  key={key}
                  className="grid min-h-8 grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)] items-center gap-3"
               >
                  <div
                     className="h-4 rounded-sm bg-white/10"
                     style={{
                        marginLeft: `${(index % 3) * 1.25}rem`,
                        width: `${9 - (index % 3)}rem`,
                     }}
                  />
                  <div className="relative h-7 rounded-sm bg-white/[0.03]">
                     <div
                        className="absolute inset-y-1 rounded-sm bg-white/10"
                        style={{
                           left: `${(index % 4) * 8}%`,
                           width: `${48 - (index % 3) * 9}%`,
                        }}
                     />
                  </div>
               </div>
            ))}
         </div>
      </div>
   );
}
