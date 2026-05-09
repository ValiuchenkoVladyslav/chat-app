import { subscribe } from "~/nats";
import { pos } from "~/os/ws";
import { ChatRepo } from "~/scylla";

export const events = pos.events.handler(async function* ({ context }) {
   console.log("Subscribing to events for user:", context.uid);

   const chats = await ChatRepo.getUserChats(context.uid);

   for await (const evt of subscribe.forUser(context.uid, chats)) {
      console.log("Received event for user:", context.uid, evt);

      yield evt;
   }
});
