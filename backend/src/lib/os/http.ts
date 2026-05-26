import { implement } from "@orpc/server";
import type {
   RequestHeadersPluginContext,
   ResponseHeadersPluginContext,
} from "@orpc/server/plugins";
import { contract } from "@repo/contract/router/http";

import { Session } from "~/auth";

export interface HTTPCtx
   extends RequestHeadersPluginContext,
      ResponseHeadersPluginContext {}

export const os = implement(contract)
   .$context<HTTPCtx>()
   .use(({ context, errors, next }) => {
      if (!context.reqHeaders || !context.resHeaders) {
         throw errors.INTERNAL_SERVER_ERROR({
            message: "Cannot be used server side",
         });
      }

      return next({
         context: {
            reqHeaders: context.reqHeaders,
            resHeaders: context.resHeaders,
         },
      });
   });

export const pos = os.use(async ({ context, errors, next }) => {
   if (!("UNAUTHORIZED" in errors)) {
      throw errors.INTERNAL_SERVER_ERROR({
         message: "Tried to check auth where it's not defined in the contract",
      });
   }

   const session = await Session.get(context.reqHeaders);
   if (!session) {
      throw errors.UNAUTHORIZED();
   }

   return next({
      context: {
         uid: session[0],
         tokenHash: session[1],
      },
   });
});
