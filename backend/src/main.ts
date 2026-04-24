import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import {
   CORSPlugin,
   RequestHeadersPlugin,
   ResponseHeadersPlugin,
} from "@orpc/server/plugins";

import { router } from "./router";

const handler = new RPCHandler(router, {
   plugins: [
      new CORSPlugin(),
      new RequestHeadersPlugin(),
      new ResponseHeadersPlugin(),
   ],
   interceptors: [
      onError((err) => {
         console.error(err);
      }),
   ],
});

const server = Bun.serve({
   async fetch(req) {
      const res = await handler.handle(req);

      return (
         res.response ??
         new Response(null, {
            status: 404,
         })
      );
   },
});

console.log("Serving on port", server.port);
