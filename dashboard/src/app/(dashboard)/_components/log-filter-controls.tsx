"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export type LogSeverityValue = "info" | "warning" | "error";
export type LogTimeValue = "hours" | "days" | "weeks";

const DEFAULT_SEVERITY = "warning" satisfies LogSeverityValue;
const DEFAULT_TIME = "hours" satisfies LogTimeValue;

const severityOptions = [
   ["info", "Info"],
   ["warning", "Warning"],
   ["error", "Error"],
] as const;

const timeOptions = [
   ["hours", "Hours"],
   ["days", "Days"],
   ["weeks", "Weeks"],
] as const;

type LogFilterControlsProps = {
   severity: LogSeverityValue;
   time: LogTimeValue;
};

export function LogFilterControls(props: LogFilterControlsProps) {
   const pathname = usePathname();
   const router = useRouter();
   const searchParams = useSearchParams();
   const [isPending, startTransition] = useTransition();

   function setFilter(
      name: "severity" | "time",
      value: string,
      defaultValue: string,
   ) {
      const nextParams = new URLSearchParams(searchParams.toString());

      if (value === defaultValue) {
         nextParams.delete(name);
      } else {
         nextParams.set(name, value);
      }

      if (name === "time") {
         nextParams.delete("from");
      }

      const query = nextParams.toString();

      startTransition(() => {
         router.replace(query ? `${pathname}?${query}` : pathname, {
            scroll: false,
         });
      });
   }

   return (
      <div className="flex flex-wrap items-center gap-3">
         <label className="flex items-center gap-2 text-sm text-fg/70">
            Severity
            <select
               value={props.severity}
               onChange={(event) =>
                  setFilter(
                     "severity",
                     event.currentTarget.value,
                     DEFAULT_SEVERITY,
                  )
               }
               disabled={isPending}
               className="h-9 rounded-md border border-white/10 bg-sc px-3 text-sm text-fg outline-none duration-200 hover:border-white/20 focus:border-white/40 disabled:opacity-60"
            >
               {severityOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                     {label}
                  </option>
               ))}
            </select>
         </label>

         <label className="flex items-center gap-2 text-sm text-fg/70">
            Time
            <select
               value={props.time}
               onChange={(event) =>
                  setFilter("time", event.currentTarget.value, DEFAULT_TIME)
               }
               disabled={isPending}
               className="h-9 rounded-md border border-white/10 bg-sc px-3 text-sm text-fg outline-none duration-200 hover:border-white/20 focus:border-white/40 disabled:opacity-60"
            >
               {timeOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                     {label}
                  </option>
               ))}
            </select>
         </label>
      </div>
   );
}
