import "./instrumentation";

import { Session } from "~/auth";
import { Log } from "~/clickhouse/observability";
import { http } from "./handler.http";
import { ws } from "./handler.ws";

Bun.serve({
   async fetch(req, server) {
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

Log.info("Server started");
