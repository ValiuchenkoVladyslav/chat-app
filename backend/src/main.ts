import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { CORSPlugin } from "@orpc/server/plugins";

const router = {};

const handler = new RPCHandler(router, {
   plugins: [new CORSPlugin()],
   interceptors: [
      onError((err) => {
         console.error(err);
      }),
   ],
});

const server = Bun.serve({
   async fetch(req) {
      const res = await handler.handle(req);

      return new Response("");
   },
});

console.log("Hello world!", server.port);

// https://github.com/middleapi/orpc-multiservice-monorepo-playground/blob/main/packages/chat-contract/src/contract/room.ts
