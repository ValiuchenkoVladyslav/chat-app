import { useState } from "react";

export interface SubmittedData {
   [k: string]: FormDataEntryValue;
}

export function useSubmit(submit: (payload: SubmittedData) => Promise<void>) {
   const [err, setErr] = useState<Error>();

   async function _submit(evt: React.SubmitEvent<HTMLFormElement>) {
      evt.preventDefault();

      const data = Object.fromEntries(new FormData(evt.currentTarget));

      try {
         await submit(data);
      } catch (err) {
         setErr(err instanceof Error ? err : new Error(String(err)));
      }
   }

   return [_submit, err] as const;
}
