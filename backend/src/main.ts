import { http } from "./handler.http";
import { ws } from "./handler.ws";

const server = Bun.serve({
   async fetch(req, server) {
      // === websocket handshake ===
      if (new URL(req.url).pathname === "/ws") {
         if (server.upgrade(req, { data: req.headers })) {
            return;
         }

         return new Response(null, { status: 500 });
      }

      // === http handler ===
      const res = await http.handle(req);

      if (res.response) {
         return res.response;
      }

      return new Response(null, { status: 404 });
   },

   websocket: {
      idleTimeout: Infinity,

      data: new Headers(),

      message(conn, msg) {
         ws.message(conn, msg, {
            context: {
               conn,
            },
         });
      },
      close(conn) {
         ws.close(conn);
      },
   },
});

console.log("Serving on port", server.port);
