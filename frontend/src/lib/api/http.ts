import { createORPCClient, createSafeClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { Contract } from "@repo/contract/router/http";

export const http = createSafeClient(
   createORPCClient<Contract>(
      new RPCLink({
         url: import.meta.env.VITE_HTTP_API,

         fetch(req, init) {
            return globalThis.fetch(req, {
               ...init,
               credentials: "include",
            });
         },
      }),
   ),
);
