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
      <div className="rounded-md border border-white/10">
         {traceSkeletonRows.map((key) => (
            <div
               key={key}
               className="grid grid-cols-[9rem_minmax(0,1fr)_7rem] gap-4 border-b border-white/10 p-3"
               aria-hidden="true"
            >
               <div className="h-4 rounded-sm bg-white/10" />
               <div className="h-4 rounded-sm bg-white/10" />
               <div className="h-4 rounded-sm bg-white/10" />
            </div>
         ))}
      </div>
   );
}
