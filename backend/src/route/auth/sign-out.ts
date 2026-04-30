import { Session } from "~/auth";
import { pos } from "~/os/http";

export const signOut = pos.auth.signOut.handler(async ({ context }) => {
   await Session.del(context.reqHeaders, context.resHeaders);

   return true as const;
});
