import {
   createORPCClient,
   createSafeClient,
   type SafeClient,
} from "@orpc/client";
import { RPCLink } from "@orpc/client/websocket";
import type { Contract } from "@repo/shared/contract/ws";
import { createContext, use } from "react";
import { redirect } from "~/router";

const WsContext = createContext<SafeClient<Contract> | null>(null);

async function connectWs() {
   const websocket = await new Promise<WebSocket | Error>((resolve) => {
      const ws = new WebSocket(import.meta.env.VITE_WS_API);

      ws.onopen = () => resolve(ws);
      ws.onclose = () => resolve(new Error("WebSocket connection closed"));
      ws.onerror = () => resolve(new Error("WebSocket connection failed"));
   });

   if (websocket instanceof Error) {
      return websocket;
   }

   return createSafeClient(
      createORPCClient<Contract>(new RPCLink({ websocket })),
   );
}

export function WsProvider(props: React.PropsWithChildren) {
   const client = use(connectWs());

   if (client instanceof Error) {
      redirect("/auth/sign-in");
   }

   return (
      <WsContext.Provider value={client}>{props.children}</WsContext.Provider>
   );
}

export function useWs() {
   const client = use(WsContext);

   if (!client) {
      throw new Error("useWs must be used within WsProvider");
   }

   return client;
}
