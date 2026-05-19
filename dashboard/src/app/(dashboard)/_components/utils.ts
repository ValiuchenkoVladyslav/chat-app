export function toIsoDate(value: string) {
   if (value.includes("T")) {
      return value.endsWith("Z") ? value : `${value}Z`;
   }

   return `${value.replace(" ", "T")}Z`;
}

export function formatTimestamp(value: string) {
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
