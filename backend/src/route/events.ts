import { subscribe } from "~/nats";
import { pos } from "~/os/ws";
import { ChatRepo } from "~/scylla";

export const events = pos.events.handler(async function* ({ context, signal }) {
   if (!signal) {
      throw new Error("Missing abort signal");
   }

   console.debug("Subscribing to events for user:", context.uid);

   const chats = await ChatRepo.getUserChats(context.uid);

   for await (const evt of subscribe.forUser(context.uid, chats, signal)) {
      console.debug("Received event for user:", context.uid, evt);

      yield evt;
   }
});
