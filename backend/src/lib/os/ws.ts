import { implement } from "@orpc/server";
import { contract } from "@repo/contract/router/ws";

import { Session } from "~/auth";

export interface WSCtx {
   conn: Bun.ServerWebSocket<Headers>;
}

export const pos = implement(contract)
   .$context<WSCtx>()
   .use(async ({ context, errors, next }) => {
      const uid = await Session.get(context.conn.data);
      if (!uid) {
         context.conn.close();
         throw errors.UNAUTHORIZED();
      }

      return next({
         context: {
            uid,
         },
      });
   });
