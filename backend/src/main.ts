import { Session } from "~/auth";
import { VERSION } from "~/env";
import { http } from "./handler.http";
import { ws } from "./handler.ws";

const server = Bun.serve({
   async fetch(req, server) {
      console.log("Incoming Request:", req.method, req.url);

      // === websocket handshake ===
      if (req.headers.get("upgrade") === "websocket") {
         const session = await Session.get(req.headers);
         if (!session) {
            return new Response(null, { status: 401 });
         }

         if (server.upgrade(req, { data: req.headers })) {
            return;
         }

         return new Response(null, { status: 426 });
      }

      // === http handler ===
      const res = await http.handle(req);

      if (res.response) {
         return res.response;
      }

      console.log("Unhandled Request:", req.method, req.url);

      return new Response(null, { status: 404 });
   },

   websocket: {
      idleTimeout: 0,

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

console.log("Current version:", VERSION);
console.log("Serving on port:", server.port);
