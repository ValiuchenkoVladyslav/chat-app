import { Suspense, useEffect, useMemo } from "react";
import { connectWs, WsProvider } from "~/api/ws";
import { Layout, Link } from "~/router";
import { HomePage } from "./(home)/+page";
import { ChatLayout } from "./chat/+layout";

export function App() {
   const ws = useMemo(connectWs, []);

   useEffect(() => {
      return () => {
         ws.then((val) => val instanceof WebSocket && val.close());
      };
   }, [ws]);

   return (
      <Suspense fallback={<span>Loading...</span>}>
         <WsProvider ws={ws}>
            <div className="flex h-screen">
               <aside className="w-64 flex flex-col">
                  <form className="p-3 flex">
                     <input
                        placeholder="search"
                        type="text"
                        name="q"
                        autoComplete="off"
                        className="min-w-0"
                     />
                  </form>

                  <nav className="flex-1 p-3 pr-1 overflow-y-scroll flex flex-col">
                     <Link href="/app">App</Link>
                     <Link href="/app/chat?id=123">Any chat</Link>
                  </nav>
               </aside>

               <main className="flex-1 p-3">
                  <HomePage />

                  <ChatLayout />
               </main>
            </div>
         </WsProvider>
      </Suspense>
   );
}

export function AppLayout() {
   return (
      <Layout path="/app">
         <App />
      </Layout>
   );
}
