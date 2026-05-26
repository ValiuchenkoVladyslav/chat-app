import { implement } from "@orpc/server";
import { contract } from "@repo/contract/router/ws";

import { Session } from "~/auth";

export interface WSCtx {
   conn: Bun.ServerWebSocket<Headers>;
}

export const pos = implement(contract)
   .$context<WSCtx>()
   .use(async ({ context, errors, next }) => {
      const session = await Session.get(context.conn.data);
      if (!session) {
         context.conn.close();
         throw errors.UNAUTHORIZED();
      }

      return next({
         context: {
            uid: session[0],
            tokenHash: session[1],
         },
      });
   });
