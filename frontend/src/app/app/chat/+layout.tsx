import { Layout } from "~/router";

export function ChatLayout() {
   return (
      <Layout path="/app/chat">
         any chat here!
         {location.search}
      </Layout>
   );
}
