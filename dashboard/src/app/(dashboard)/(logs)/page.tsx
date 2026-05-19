import { getRecentLogs } from "./actions";

export default async function LogsPage() {
   const recentLogs = await getRecentLogs();

   return (
      <div>
         Logs
         <ul>
            {recentLogs.map((log) => (
               <li key={`${log.timestamp}${log.trace_id}${log.kind}`}>
                  {JSON.stringify(log)}
               </li>
            ))}
         </ul>
      </div>
   );
}
