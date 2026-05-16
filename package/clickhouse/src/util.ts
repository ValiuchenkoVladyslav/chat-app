export function toCHDate(date: Date): string {
   return date.toISOString().replace("T", " ").replace("Z", "");
}
