import { Session } from "~/auth";
import { pos } from "~/os";

export const signOut = pos.user.auth.signOut.handler(async ({ context }) => {
   await Session.del(context.reqHeaders, context.resHeaders);

   return true as const;
});
