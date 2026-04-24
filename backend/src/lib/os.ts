import { implement } from "@orpc/server";
import type {
   RequestHeadersPluginContext,
   ResponseHeadersPluginContext,
} from "@orpc/server/plugins";
import { contract } from "@repo/shared/contract";

export interface Ctx
   extends RequestHeadersPluginContext,
      ResponseHeadersPluginContext {}

export const os = implement(contract)
   .$context<Ctx>()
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
